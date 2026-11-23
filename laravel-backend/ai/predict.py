"""
Classify a bitter-gourd leaf using the trained GourDian AI model.
"""

import argparse
import json
import os
from pathlib import Path

os.environ.setdefault("KERAS_BACKEND", "tensorflow")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import keras
import numpy as np
from PIL import Image, ImageOps


BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "BEST_MODEL.keras"
CLASSES_PATH = BASE_DIR / "models" / "BEST_MODEL_classes.json"
VALIDATOR_MODEL_PATH = BASE_DIR / "models" / "LEAF_VALIDATOR.keras"
VALIDATOR_CONFIG_PATH = BASE_DIR / "models" / "LEAF_VALIDATOR_config.json"

EXPECTED_LABELS = [
    "Downey mildew",
    "Fresh leaf",
    "Fusarium wilt",
    "Mosaic virus",
]

DISPLAY_NAMES = {
    "Downey mildew": "Downy Mildew",
    "Fresh leaf": "Healthy Leaf",
    "Fusarium wilt": "Fusarium Wilt",
    "Mosaic virus": "Mosaic Virus",
}


class LeafValidator:
    """
    Validate whether an uploaded image contains a bitter-gourd leaf.
    """

    def __init__(self) -> None:
        if not VALIDATOR_MODEL_PATH.is_file():
            raise FileNotFoundError(
                f"Validator model not found: {VALIDATOR_MODEL_PATH}"
            )

        if not VALIDATOR_CONFIG_PATH.is_file():
            raise FileNotFoundError(
                f"Validator config not found: {VALIDATOR_CONFIG_PATH}"
            )

        with VALIDATOR_CONFIG_PATH.open(encoding="utf-8") as file:
            config = json.load(file)

        if (
            config.get("version") != "leaf-validator-v1"
            or config.get("backbone") != "MobileNetV2"
            or config.get("img_size") != 224
            or config.get("positive_label") != "bitter gourd leaf"
        ):
            raise ValueError("Unexpected leaf validator configuration.")

        self.threshold = float(os.getenv("VALIDATOR_THRESHOLD", "0.5"))

        if not 0 < self.threshold <= 1:
            raise ValueError("Invalid leaf validator threshold.")

        self.model = keras.models.load_model(
            VALIDATOR_MODEL_PATH,
            compile=False,
            safe_mode=True,
        )

        if tuple(self.model.input_shape) != (None, 224, 224, 3):
            raise ValueError(
                f"Unexpected validator input: {self.model.input_shape}"
            )

        if tuple(self.model.output_shape) != (None, 1):
            raise ValueError(
                f"Unexpected validator output: {self.model.output_shape}"
            )

    def predict(self, image_path: Path) -> dict:
        """
        Return the bitter-gourd leaf acceptance decision.
        """
        with Image.open(image_path) as image:
            image = ImageOps.exif_transpose(image)
            image = image.convert("RGB")
            image = image.resize(
                (224, 224),
                Image.Resampling.BILINEAR,
            )

            pixels = np.asarray(image, dtype=np.float32)

        # The validator contains its own Rescaling layer.
        # Do not normalize the pixels here.
        batch = np.expand_dims(pixels, axis=0)

        output = np.asarray(
            self.model.predict(batch, verbose=0),
            dtype=np.float32,
        )

        if output.shape != (1, 1):
            raise ValueError("Unexpected validator prediction shape.")

        score = float(output[0, 0])

        if not np.isfinite(score) or not 0 <= score <= 1:
            raise ValueError("Invalid validator prediction score.")

        return {
            "isBitterGourdLeaf": score >= self.threshold,
            "leafConfidenceScore": score,
            "leafThreshold": self.threshold,
        }

class LeafClassifier:
    """
    Load the model and classify leaf images.
    """

    def __init__(self) -> None:
        if not MODEL_PATH.is_file():
            raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

        if not CLASSES_PATH.is_file():
            raise FileNotFoundError(
                f"Class mapping not found: {CLASSES_PATH}"
            )

        with CLASSES_PATH.open(encoding="utf-8") as file:
            self.labels = json.load(file)

        if self.labels != EXPECTED_LABELS:
            raise ValueError(
                "Class labels or their order do not match "
                "the verified model mapping."
            )

        self.model = keras.models.load_model(
            MODEL_PATH,
            compile=False,
            safe_mode=True,
        )

        if tuple(self.model.input_shape) != (None, 224, 224, 3):
            raise ValueError(
                f"Unexpected input shape: {self.model.input_shape}"
            )

        if tuple(self.model.output_shape) != (None, 4):
            raise ValueError(
                f"Unexpected output shape: {self.model.output_shape}"
            )

    def prepare_image(self, image_path: Path) -> np.ndarray:
        """
        Apply the notebook's single-image preprocessing.
        """
        with Image.open(image_path) as image:
            image = ImageOps.exif_transpose(image)
            image = image.convert("RGB")
            image = image.resize(
                (224, 224),
                Image.Resampling.BILINEAR,
            )
            pixels = np.asarray(image, dtype=np.float32)

        # Keep pixels at 0–255: rescaling is already inside the model.
        return np.expand_dims(pixels, axis=0)

    def predict(self, image_path: Path) -> dict:
        """
        Return the predicted label and all class probabilities.
        """
        batch = self.prepare_image(image_path)

        probabilities = np.asarray(
            self.model.predict(batch, verbose=0),
            dtype=np.float32,
        )[0]

        if (
            probabilities.shape != (4,)
            or not np.isfinite(probabilities).all()
            or (probabilities < 0).any()
            or (probabilities > 1).any()
            or not np.isclose(probabilities.sum(), 1.0, atol=0.001)
        ):
            raise ValueError("Model returned invalid probabilities.")

        output_index = int(np.argmax(probabilities))
        model_label = self.labels[output_index]

        return {
            "outputIndex": output_index,
            "modelLabel": model_label,
            "displayName": DISPLAY_NAMES[model_label],
            "confidenceScore": float(probabilities[output_index]),
            "probabilities": [
                {
                    "outputIndex": index,
                    "modelLabel": label,
                    "displayName": DISPLAY_NAMES[label],
                    "probability": float(probabilities[index]),
                }
                for index, label in enumerate(self.labels)
            ],
        }


def main() -> None:
    """
    Classify the image supplied through the terminal.
    """
    parser = argparse.ArgumentParser(
        description="Classify a bitter-gourd leaf image."
    )
    parser.add_argument("image", type=Path)
    arguments = parser.parse_args()

    image_path = arguments.image.resolve()

    if not image_path.is_file():
        parser.error(f"Image not found: {image_path}")

    print("Loading model...", flush=True)
    classifier = LeafClassifier()

    print("Classifying image...", flush=True)
    result = classifier.predict(image_path)

    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()