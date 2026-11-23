"""
Provide GourDian AI leaf classification through a local HTTP API.
"""

import hashlib
import math
import logging
import os
import secrets
import tempfile
import warnings
from time import perf_counter
from contextlib import asynccontextmanager
from pathlib import Path
from threading import Lock
from typing import Annotated

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request, UploadFile
from fastapi.security import APIKeyHeader
import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

from predict import LeafClassifier, LeafValidator, MODEL_PATH


BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

MAX_FILE_BYTES = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 20_000_000
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}

Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS

logger = logging.getLogger(__name__)
prediction_lock = Lock()

service_key_header = APIKeyHeader(
    name="X-API-Key",
    auto_error=False,
)


def require_service_key(
    request: Request,
    supplied_key: Annotated[
        str | None,
        Depends(service_key_header),
    ],
) -> None:
    """
    Allow requests only when the configured service key matches.
    """
    if supplied_key is None:
        supplied_key = request.headers.get("X-Service-Key")

    expected_key = os.environ.get("AI_SERVICE_KEY", "")

    if (
        not supplied_key
        or not expected_key
        or not secrets.compare_digest(
            supplied_key.encode(),
            expected_key.encode(),
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid service key.",
        )


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Load the classifier once when the API starts.
    """
    if not os.environ.get("AI_SERVICE_KEY", "").strip():
        raise RuntimeError("AI_SERVICE_KEY is missing from .env.")

    app.state.confidence_threshold = float(os.getenv("CONFIDENCE_THRESHOLD", "0.70"))
    app.state.min_side = int(os.getenv("MIN_IMAGE_SIDE", "100"))
    app.state.min_brightness = float(os.getenv("MIN_BRIGHTNESS", "35"))
    app.state.max_brightness = float(os.getenv("MAX_BRIGHTNESS", "230"))
    app.state.min_sharpness = float(os.getenv("MIN_SHARPNESS", "15"))

    if not (
        0 <= app.state.confidence_threshold <= 1
        and app.state.min_side >= 3
        and 0 <= app.state.min_brightness < app.state.max_brightness <= 255
        and math.isfinite(app.state.min_sharpness)
        and app.state.min_sharpness >= 0
    ):
        raise RuntimeError("Invalid inference thresholds.")

    app.state.validator = LeafValidator()
    app.state.classifier = LeafClassifier()
    app.state.model_sha256 = hashlib.sha256(
        MODEL_PATH.read_bytes()
    ).hexdigest()

    yield


app = FastAPI(
    title="GourDian AI Inference",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


@app.get(
    "/health",
    dependencies=[Depends(require_service_key)],
)
def health(request: Request) -> dict:
    """
    Report whether the model has loaded successfully.
    """
    return {
        "status": "ready",
        "modelSha256": request.app.state.model_sha256,
        "labels": request.app.state.classifier.labels,
        "validatorVersion": "leaf-validator-v1",
        "validatorThreshold": request.app.state.validator.threshold,
        "confidenceThreshold": request.app.state.confidence_threshold,
    }


def photo_quality(path: Path, settings) -> tuple[dict, str | None]:
    with Image.open(path) as uploaded:
        image = ImageOps.exif_transpose(uploaded)
        width, height = image.size
        if min(width, height) < settings.min_side:
            return {"width": width, "height": height}, "too_small"

        gray = image.convert("L")
        gray.thumbnail((512, 512))
        pixels = np.asarray(gray, dtype=np.float32)

    brightness = float(pixels.mean())
    # Very narrow photos can shrink below three pixels on one axis.
    sharpness = 0.0
    if min(pixels.shape) >= 3:
        laplacian = (
            pixels[:-2, 1:-1] + pixels[2:, 1:-1]
            + pixels[1:-1, :-2] + pixels[1:-1, 2:]
            - 4 * pixels[1:-1, 1:-1]
        )
        sharpness = float(laplacian.var())

    quality = {
        "width": width, "height": height,
        "brightness": round(brightness, 1), "sharpness": round(sharpness, 1),
    }
    if quality["brightness"] < settings.min_brightness:
        return quality, "too_dark"
    if quality["brightness"] > settings.max_brightness:
        return quality, "too_bright"
    if settings.min_sharpness and quality["sharpness"] < settings.min_sharpness:
        return quality, "too_blurry"
    return quality, None


@app.post(
    "/predict",
    dependencies=[Depends(require_service_key)],
)
def predict(request: Request, image: UploadFile) -> dict:
    """
    Validate an uploaded image and return model probabilities.
    """
    temporary_path = None
    started = perf_counter()
    state = request.app.state

    try:
        contents = image.file.read(MAX_FILE_BYTES + 1)

        if not contents:
            raise HTTPException(
                status_code=422,
                detail="The image is empty.",
            )

        if len(contents) > MAX_FILE_BYTES:
            raise HTTPException(
                status_code=413,
                detail="The image must not exceed 10 MB.",
            )

        # Close the temporary file before Pillow reads it on Windows.
        with tempfile.NamedTemporaryFile(
            suffix=".img",
            delete=False,
        ) as temporary_file:
            temporary_file.write(contents)
            temporary_path = Path(temporary_file.name)

        try:
            with warnings.catch_warnings():
                warnings.simplefilter(
                    "error",
                    Image.DecompressionBombWarning,
                )

                with Image.open(temporary_path) as uploaded:
                    if uploaded.format not in ALLOWED_FORMATS:
                        raise HTTPException(
                            status_code=422,
                            detail="Use a JPEG, PNG, or WebP image.",
                        )

                    if (
                        uploaded.width * uploaded.height
                        > MAX_IMAGE_PIXELS
                    ):
                        raise HTTPException(
                            status_code=422,
                            detail="The image exceeds 20 megapixels.",
                        )

                    uploaded.verify()

                quality, reason = photo_quality(temporary_path, state)

        except (
            UnidentifiedImageError,
            OSError,
            SyntaxError,
            Image.DecompressionBombError,
            Image.DecompressionBombWarning,
        ) as error:
            raise HTTPException(
                status_code=422,
                detail="The image is invalid or too large.",
            ) from error

        if reason is not None:
            return {"accepted": False, "reason": reason, "quality": quality}

        # Serialize predictions to limit simultaneous CPU/model usage.
        with prediction_lock:
            validation = request.app.state.validator.predict(
                temporary_path
            )

            if not validation["isBitterGourdLeaf"]:
                return {
                    "accepted": False,
                    "reason": "not_bitter_gourd_leaf",
                    "quality": quality,
                }

            result = request.app.state.classifier.predict(
                temporary_path
            )

        return {
            **result,
            "accepted": True,
            "is_confident": result["confidenceScore"] >= state.confidence_threshold,
            "quality": quality,
            "validator_score": validation["leafConfidenceScore"],
            "validator_version": "leaf-validator-v1",
            "inference_ms": round((perf_counter() - started) * 1000, 1),
            "modelSha256": state.model_sha256,
        }

    except HTTPException:
        raise

    except Exception as error:
        logger.exception("Leaf classification failed.")

        raise HTTPException(
            status_code=503,
            detail="The classification service could not predict.",
        ) from error

    finally:
        image.file.close()

        if temporary_path is not None:
            temporary_path.unlink(missing_ok=True)