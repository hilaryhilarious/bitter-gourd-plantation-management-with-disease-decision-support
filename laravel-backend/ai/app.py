"""
Provide GourDian AI leaf classification through a local HTTP API.
"""

import hashlib
import logging
import os
import secrets
import tempfile
import warnings
from contextlib import asynccontextmanager
from pathlib import Path
from threading import Lock
from typing import Annotated

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request, UploadFile
from fastapi.security import APIKeyHeader
from PIL import Image, UnidentifiedImageError

from predict import LeafClassifier, LeafValidator, MODEL_PATH


BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_IMAGE_PIXELS = 20_000_000
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}

Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS

logger = logging.getLogger(__name__)
prediction_lock = Lock()

service_key_header = APIKeyHeader(
    name="X-Service-Key",
    auto_error=False,
)


def require_service_key(
    supplied_key: Annotated[
        str | None,
        Depends(service_key_header),
    ],
) -> None:
    """
    Allow requests only when the configured service key matches.
    """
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
    }


@app.post(
    "/predict",
    dependencies=[Depends(require_service_key)],
)
def predict(request: Request, image: UploadFile) -> dict:
    """
    Validate an uploaded image and return model probabilities.
    """
    temporary_path = None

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
                detail="The image must not exceed 5 MB.",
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

        # Serialize predictions to limit simultaneous CPU/model usage.
        with prediction_lock:
            validation = request.app.state.validator.predict(
                temporary_path
            )

            if not validation["isBitterGourdLeaf"]:
                raise HTTPException(
                    status_code=422,
                    detail=(
                        "The image was not recognized as a bitter-gourd leaf. "
                        "Please upload a clear photo of a bitter-gourd leaf."
                    ),
                )

            result = request.app.state.classifier.predict(
                temporary_path
            )

        return {
            **result,
            "modelSha256": request.app.state.model_sha256,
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