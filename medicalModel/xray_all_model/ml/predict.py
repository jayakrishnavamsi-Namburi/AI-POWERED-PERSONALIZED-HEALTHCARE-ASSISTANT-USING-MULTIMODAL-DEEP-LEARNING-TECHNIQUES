import os
import sys
import json
import argparse
import traceback

# Ensure ultralytics uses local project workspace for config
os.environ["YOLO_CONFIG_DIR"] = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "yolo_config"
)

import numpy as np
import pydicom
import torch
import torch.nn as nn

from PIL import Image
from torchvision import transforms
from torchvision.models import resnet18

from ultralytics import YOLO


# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.abspath(__file__)
    )
)

# ------------------------------------------------------------
# Model paths
# ------------------------------------------------------------

BODY_MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "body_part_resnet18.pth"
)

FRACTURE_MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "fracture_fracatlas_resnet18.pth"
)

LOCALIZATION_MODEL_PATH = os.path.join(
    BASE_DIR,
    "runs",
    "fracatlas_localization",
    "yolo11n_fracatlas",
    "weights",
    "best.pt"
)

# ------------------------------------------------------------
# Output directory
# ------------------------------------------------------------

OUTPUT_DIR = os.path.join(
    BASE_DIR,
    "results",
    "api_predictions"
)

os.makedirs(
    OUTPUT_DIR,
    exist_ok=True
)

# ------------------------------------------------------------
# Thresholds
# ------------------------------------------------------------

BODY_THRESHOLD = 0.80

FRACTURE_THRESHOLD = 0.55

LOCALIZATION_CONFIDENCE = 0.10

MAX_LOCALIZATION_DETECTIONS = 3

# ------------------------------------------------------------
# Image sizes
# ------------------------------------------------------------

IMAGE_SIZE = 224

YOLO_IMAGE_SIZE = 640

# ------------------------------------------------------------
# Device
# ------------------------------------------------------------

DEVICE = torch.device(
    "cpu"
)


# ============================================================
# BODY PART LABELS
# ============================================================

BODY_PARTS = [
    "Abdomen",
    "Ankle",
    "Cervical Spine",
    "Chest",
    "Clavicles",
    "Elbow",
    "Feet",
    "Finger",
    "Forearm",
    "Hand",
    "Hip",
    "Knee",
    "Lower Leg",
    "Lumbar Spine",
    "Others",
    "Pelvis",
    "Shoulder",
    "Sinus",
    "Skull",
    "Thigh",
    "Thoracic Spine",
    "Wrist"
]

NUM_BODY_CLASSES = len(
    BODY_PARTS
)


# ============================================================
# TRANSFORMS
# ============================================================

# ------------------------------------------------------------
# Model 1 preprocessing
#
# Model 1 was trained using:
#
# Resize
# ToTensor
# grayscale -> 3 channels
#
# No ImageNet normalization.
# ------------------------------------------------------------

body_transform = transforms.Compose(
    [
        transforms.Resize(
            (IMAGE_SIZE, IMAGE_SIZE)
        ),
        transforms.ToTensor()
    ]
)


# ------------------------------------------------------------
# Model 2 preprocessing
#
# Model 2 was trained using:
#
# Resize
# grayscale -> 3 channels
# ToTensor
# ImageNet normalization
# ------------------------------------------------------------

fracture_transform = transforms.Compose(
    [
        transforms.Resize(
            (IMAGE_SIZE, IMAGE_SIZE)
        ),

        transforms.Grayscale(
            num_output_channels=3
        ),

        transforms.ToTensor(),

        transforms.Normalize(
            mean=[
                0.485,
                0.456,
                0.406
            ],
            std=[
                0.229,
                0.224,
                0.225
            ]
        )
    ]
)


# ============================================================
# MODEL 1 - LOAD BODY PART MODEL
# ============================================================

def load_body_model():

    model = resnet18(
        weights=None
    )

    model.fc = nn.Linear(
        model.fc.in_features,
        NUM_BODY_CLASSES
    )

    checkpoint = torch.load(
        BODY_MODEL_PATH,
        map_location=DEVICE
    )

    # Handle checkpoint formats
    if (
        isinstance(checkpoint, dict)
        and "model_state_dict" in checkpoint
    ):

        state_dict = (
            checkpoint[
                "model_state_dict"
            ]
        )

    else:

        state_dict = checkpoint

    model.load_state_dict(
        state_dict
    )

    model.to(
        DEVICE
    )

    model.eval()

    return model


# ============================================================
# MODEL 2 - LOAD FRACTURE MODEL
# ============================================================

def load_fracture_model():

    model = resnet18(
        weights=None
    )

    model.fc = nn.Linear(
        model.fc.in_features,
        1
    )

    checkpoint = torch.load(
        FRACTURE_MODEL_PATH,
        map_location=DEVICE,
        weights_only=False
    )

    # FracAtlas checkpoint format
    if (
        isinstance(checkpoint, dict)
        and "model_state_dict" in checkpoint
    ):

        state_dict = (
            checkpoint[
                "model_state_dict"
            ]
        )

    else:

        state_dict = checkpoint

    model.load_state_dict(
        state_dict
    )

    model.to(
        DEVICE
    )

    model.eval()

    return model


# ============================================================
# MODEL 3 - LOAD YOLO MODEL
# ============================================================

def load_localization_model():

    model = YOLO(
        LOCALIZATION_MODEL_PATH
    )

    return model


# ============================================================
# LOAD ALL MODELS
# ============================================================

def load_all_models():

    body_model = load_body_model()

    fracture_model = (
        load_fracture_model()
    )

    localization_model = (
        load_localization_model()
    )

    return (
        body_model,
        fracture_model,
        localization_model
    )


# ============================================================
# DICOM IMAGE LOADING
# ============================================================

def load_dicom_image(
    file_path
):

    ds = pydicom.dcmread(
        file_path
    )

    # Read pixel data
    image = (
        ds.pixel_array
        .astype(np.float32)
    )

    # --------------------------------------------------------
    # MONOCHROME1
    #
    # In MONOCHROME1:
    # lower values are brighter.
    #
    # Invert to standard X-ray representation.
    # --------------------------------------------------------

    if (
        getattr(
            ds,
            "PhotometricInterpretation",
            ""
        )
        == "MONOCHROME1"
    ):

        image = (
            image.max()
            - image
        )

    # --------------------------------------------------------
    # Normalize to 0-255
    # --------------------------------------------------------

    image_min = image.min()

    image_max = image.max()

    if image_max > image_min:

        image = (
            (image - image_min)
            /
            (image_max - image_min)
            * 255.0
        )

    else:

        image = np.zeros_like(
            image
        )

    image = image.astype(
        np.uint8
    )

    return Image.fromarray(
        image
    ).convert("L")


# ============================================================
# NORMAL IMAGE LOADING
# ============================================================

def load_normal_image(
    file_path
):

    image = Image.open(
        file_path
    )

    return image.convert(
        "L"
    )


# ============================================================
# LOAD ANY SUPPORTED X-RAY
# ============================================================

def load_image(
    file_path
):

    if not os.path.exists(
        file_path
    ):

        raise FileNotFoundError(
            f"Image not found: "
            f"{file_path}"
        )

    extension = (
        os.path.splitext(
            file_path
        )[1]
        .lower()
    )

    if extension == ".dcm":

        return load_dicom_image(
            file_path
        )

    if extension in [
        ".jpg",
        ".jpeg",
        ".png",
        ".bmp",
        ".tif",
        ".tiff"
    ]:

        return load_normal_image(
            file_path
        )

    raise ValueError(
        "Unsupported image format: "
        f"{extension}"
    )


# ============================================================
# MODEL 1 - BODY PART PREDICTION
# ============================================================

def predict_body_part(
    image,
    model
):

    # --------------------------------------------------------
    # Preprocess
    # --------------------------------------------------------

    tensor = body_transform(
        image
    )

    # --------------------------------------------------------
    # Convert grayscale:
    #
    # [1,224,224]
    #
    # to
    #
    # [3,224,224]
    # --------------------------------------------------------

    tensor = tensor.repeat(
        3,
        1,
        1
    )

    # --------------------------------------------------------
    # Add batch dimension
    #
    # [3,224,224]
    #
    # ->
    #
    # [1,3,224,224]
    # --------------------------------------------------------

    tensor = tensor.unsqueeze(
        0
    )

    tensor = tensor.to(
        DEVICE
    )

    # --------------------------------------------------------
    # Inference
    # --------------------------------------------------------

    with torch.no_grad():

        logits = model(
            tensor
        )

        probabilities = (
            torch.sigmoid(
                logits
            )[0]
        )

    probabilities_np = (
        probabilities
        .cpu()
        .numpy()
    )

    # --------------------------------------------------------
    # Sort by probability
    # --------------------------------------------------------

    sorted_indices = (
        np.argsort(
            probabilities_np
        )[::-1]
    )

    primary_index = int(
        sorted_indices[0]
    )

    primary_label = (
        BODY_PARTS[
            primary_index
        ]
    )

    primary_confidence = float(
        probabilities_np[
            primary_index
        ]
    )

    # --------------------------------------------------------
    # Multi-label predictions
    # --------------------------------------------------------

    detected_parts = []

    for index in sorted_indices:

        index = int(index)

        probability = float(
            probabilities_np[
                index
            ]
        )

        if (
            probability
            >= BODY_THRESHOLD
        ):

            detected_parts.append(
                {
                    "label": BODY_PARTS[
                        index
                    ],
                    "confidence": probability
                }
            )

    # --------------------------------------------------------
    # All probabilities
    # --------------------------------------------------------

    all_probabilities = {}

    for index, label in enumerate(
        BODY_PARTS
    ):

        all_probabilities[
            label
        ] = float(
            probabilities_np[
                index
            ]
        )

    return {
        "label": primary_label,
        "confidence": primary_confidence,
        "detectedParts": detected_parts,
        "allProbabilities": all_probabilities
    }


# ============================================================
# MODEL 2 - FRACTURE PREDICTION
# ============================================================

def predict_fracture(
    image,
    model
):

    # --------------------------------------------------------
    # IMPORTANT
    #
    # fracture_transform already converts grayscale
    # to 3 channels.
    # --------------------------------------------------------

    tensor = fracture_transform(
        image
    )

    # --------------------------------------------------------
    # Add batch dimension
    #
    # [3,224,224]
    #
    # ->
    #
    # [1,3,224,224]
    # --------------------------------------------------------

    tensor = tensor.unsqueeze(
        0
    )

    tensor = tensor.to(
        DEVICE
    )

    # --------------------------------------------------------
    # Inference
    # --------------------------------------------------------

    with torch.no_grad():

        logits = model(
            tensor
        )

        # FracAtlas Model 2:
        #
        # sigmoid output directly represents
        # fracture probability.

        fracture_probability = (
            torch.sigmoid(
                logits
            )[0][0]
            .item()
        )

    not_fracture_probability = (
        1.0
        - fracture_probability
    )

    is_fractured = (
        fracture_probability
        >= FRACTURE_THRESHOLD
    )

    return {
        "detected": bool(
            is_fractured
        ),
        "probability": float(
            fracture_probability
        ),
        "notFractureProbability": float(
            not_fracture_probability
        ),
        "threshold": float(
            FRACTURE_THRESHOLD
        )
    }


# ============================================================
# MODEL 3 - FRACTURE LOCALIZATION
# ============================================================

def predict_localization(
    image,
    model,
    output_path
):

    # --------------------------------------------------------
    # YOLO prediction
    # --------------------------------------------------------

    results = model.predict(
        source=image.convert("RGB"),
        imgsz=YOLO_IMAGE_SIZE,
        conf=LOCALIZATION_CONFIDENCE,
        max_det=MAX_LOCALIZATION_DETECTIONS,
        verbose=False
    )

    result = results[0]

    detections = []

    # --------------------------------------------------------
    # Extract bounding boxes
    # --------------------------------------------------------

    if result.boxes is not None:

        boxes = result.boxes

        number_of_boxes = len(
            boxes
        )

        for i in range(
            number_of_boxes
        ):

            confidence = float(
                boxes.conf[i]
                .item()
            )

            class_id = int(
                boxes.cls[i]
                .item()
            )

            coordinates = (
                boxes.xyxy[i]
                .cpu()
                .numpy()
            )

            x1, y1, x2, y2 = (
                coordinates
            )

            detections.append(
                {
                    "class": "fracture",
                    "classId": class_id,
                    "confidence": confidence,
                    "x1": float(x1),
                    "y1": float(y1),
                    "x2": float(x2),
                    "y2": float(y2)
                }
            )

    # --------------------------------------------------------
    # Sort highest confidence first
    # --------------------------------------------------------

    detections.sort(
        key=lambda item:
        item["confidence"],
        reverse=True
    )

    # --------------------------------------------------------
    # Save annotated image
    # --------------------------------------------------------

    annotated_image_path = None

    if len(detections) > 0:

        plotted = result.plot()

        # Ultralytics returns BGR.
        # Convert to RGB.

        plotted_rgb = (
            plotted[:, :, ::-1]
        )

        annotated_image = (
            Image.fromarray(
                plotted_rgb
            )
        )

        annotated_image.save(
            output_path
        )

        annotated_image_path = (
            output_path
        )

    return {
        "detected": bool(
            len(detections) > 0
        ),
        "count": len(
            detections
        ),
        "confidenceThreshold": float(
            LOCALIZATION_CONFIDENCE
        ),
        "regions": detections,
        "annotatedImage": (
            annotated_image_path
        )
    }


# ============================================================
# MAIN ANALYSIS PIPELINE
# ============================================================

def analyze_xray(
    image_path
):

    # --------------------------------------------------------
    # Check models
    # --------------------------------------------------------

    required_models = [
        BODY_MODEL_PATH,
        FRACTURE_MODEL_PATH,
        LOCALIZATION_MODEL_PATH
    ]

    for model_path in required_models:

        if not os.path.exists(
            model_path
        ):

            raise FileNotFoundError(
                "Required model not found: "
                f"{model_path}"
            )

    # --------------------------------------------------------
    # Load image
    # --------------------------------------------------------

    image = load_image(
        image_path
    )

    original_width, original_height = (
        image.size
    )

    # --------------------------------------------------------
    # Load all models
    # --------------------------------------------------------

    (
        body_model,
        fracture_model,
        localization_model
    ) = load_all_models()

    # ========================================================
    # MODEL 1
    # ========================================================

    body_result = (
        predict_body_part(
            image,
            body_model
        )
    )

    # ========================================================
    # MODEL 2
    # ========================================================

    fracture_result = (
        predict_fracture(
            image,
            fracture_model
        )
    )

    # ========================================================
    # MODEL 3
    #
    # Only execute localization if Model 2
    # detects fracture.
    # ========================================================

    localization_result = {
        "detected": False,
        "count": 0,
        "confidenceThreshold": float(
            LOCALIZATION_CONFIDENCE
        ),
        "regions": [],
        "annotatedImage": None,
        "status": "skipped"
    }

    if (
        fracture_result["detected"]
        or fracture_result.get("probability", 0) >= 0.20
    ):

        # ----------------------------------------------------
        # Create unique output filename
        # ----------------------------------------------------

        original_filename = os.path.basename(
            image_path
        )

        filename_without_ext = (
            os.path.splitext(
                original_filename
            )[0]
        )

        output_filename = (
            f"{filename_without_ext}"
            f"_localized.jpg"
        )

        output_path = os.path.join(
            OUTPUT_DIR,
            output_filename
        )

        localization_result = (
            predict_localization(
                image,
                localization_model,
                output_path
            )
        )

        if localization_result[
            "detected"
        ]:

            localization_result[
                "status"
            ] = "completed"

            fracture_result["detected"] = True

        else:

            localization_result[
                "status"
            ] = "no_region_detected"

    # ========================================================
    # FINAL RESULT
    # ========================================================

    result = {
        "success": True,

        "image": {
            "filename": os.path.basename(
                image_path
            ),
            "width": int(
                original_width
            ),
            "height": int(
                original_height
            ),
            "mode": image.mode
        },

        "bodyPart": body_result,

        "fracture": fracture_result,

        "localization": localization_result,

        "pipeline": {
            "model1": "Body Part ResNet18",
            "model2": "FracAtlas Fracture ResNet18",
            "model3": "FracAtlas YOLO11n",
            "bodyThreshold": BODY_THRESHOLD,
            "fractureThreshold": FRACTURE_THRESHOLD,
            "localizationConfidence": (
                LOCALIZATION_CONFIDENCE
            )
        },

        "disclaimer": (
            "Research/demo prototype. "
            "Not for clinical diagnosis."
        )
    }

    return result


# ============================================================
# JSON OUTPUT FUNCTION
# ============================================================

def print_json(
    data
):

    print(
        json.dumps(
            data,
            indent=2
        )
    )


# ============================================================
# COMMAND-LINE ENTRY POINT
# ============================================================

def main():

    parser = argparse.ArgumentParser(
        description=(
            "Three-stage X-ray analysis "
            "using Body Part ResNet18, "
            "FracAtlas Fracture ResNet18 "
            "and YOLO11n localization."
        )
    )

    parser.add_argument(
        "image",
        help=(
            "Path to X-ray image "
            "(JPG, JPEG, PNG or DICOM)"
        )
    )

    args = parser.parse_args()

    try:

        result = analyze_xray(
            args.image
        )

        print_json(
            result
        )

        return 0

    except Exception as e:

        error_result = {
            "success": False,
            "error": str(e)
        }

        print_json(
            error_result
        )

        return 1


# ============================================================
# RUN
# ============================================================

if __name__ == "__main__":

    sys.exit(
        main()
    )