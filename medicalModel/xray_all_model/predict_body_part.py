import os
import sys
import numpy as np
import torch
import torch.nn as nn
import pydicom

from PIL import Image
from torchvision.models import resnet18
from torchvision import transforms


# ============================================================
# CONFIG
# ============================================================

MODEL_PATH = "models/body_part_resnet18.pth"

NUM_CLASSES = 22

# Optimized threshold from validation evaluation
THRESHOLD = 0.80

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)


# ============================================================
# BODY PARTS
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


# ============================================================
# DICOM -> PIL IMAGE
# ============================================================

def load_dicom(path):

    dicom = pydicom.dcmread(path)

    pixels = dicom.pixel_array.astype(np.float32)

    # --------------------------------------------------------
    # MONOCHROME1 needs inversion
    # --------------------------------------------------------

    if getattr(
        dicom,
        "PhotometricInterpretation",
        ""
    ) == "MONOCHROME1":

        pixels = pixels.max() - pixels

    # --------------------------------------------------------
    # Normalize pixel values
    # --------------------------------------------------------

    min_value = pixels.min()
    max_value = pixels.max()

    if max_value > min_value:

        pixels = (
            pixels - min_value
        ) / (
            max_value - min_value
        )

    else:

        pixels = np.zeros_like(pixels)

    # --------------------------------------------------------
    # Convert to 8-bit
    # --------------------------------------------------------

    pixels = (
        pixels * 255
    ).clip(
        0,
        255
    ).astype(
        np.uint8
    )

    # --------------------------------------------------------
    # Convert to PIL grayscale
    # --------------------------------------------------------

    image = Image.fromarray(
        pixels
    ).convert("L")

    return image


# ============================================================
# IMAGE TRANSFORM
# ============================================================

transform = transforms.Compose([

    transforms.Resize(
        (224, 224)
    ),

    transforms.ToTensor(),

    # Grayscale -> 3 channels
    transforms.Lambda(
        lambda x: x.repeat(3, 1, 1)
    ),

    # ImageNet normalization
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
])


# ============================================================
# CREATE MODEL
# ============================================================

def create_model():

    model = resnet18(
        weights=None
    )

    model.fc = nn.Linear(
        model.fc.in_features,
        NUM_CLASSES
    )

    return model


# ============================================================
# LOAD TRAINED MODEL
# ============================================================

def load_model():

    model = create_model()

    checkpoint = torch.load(
        MODEL_PATH,
        map_location=DEVICE
    )

    # --------------------------------------------------------
    # Support normal state_dict
    # --------------------------------------------------------

    if isinstance(checkpoint, dict):

        if "model_state_dict" in checkpoint:

            model.load_state_dict(
                checkpoint["model_state_dict"]
            )

        else:

            model.load_state_dict(
                checkpoint
            )

    else:

        model.load_state_dict(
            checkpoint
        )

    model.to(DEVICE)

    model.eval()

    return model


# ============================================================
# PREDICTION
# ============================================================

def predict(
    model,
    image_path
):

    # --------------------------------------------------------
    # Load DICOM
    # --------------------------------------------------------

    image = load_dicom(
        image_path
    )

    # --------------------------------------------------------
    # Transform image
    # --------------------------------------------------------

    tensor = transform(
        image
    )

    # Add batch dimension
    tensor = tensor.unsqueeze(
        0
    )

    tensor = tensor.to(
        DEVICE
    )

    # --------------------------------------------------------
    # Model prediction
    # --------------------------------------------------------

    with torch.no_grad():

        logits = model(
            tensor
        )

        probabilities = torch.sigmoid(
            logits
        )[0]

    probabilities = (
        probabilities
        .cpu()
        .numpy()
    )

    return probabilities


# ============================================================
# MAIN
# ============================================================

def main():

    print("=" * 70)
    print("X-RAY BODY PART PREDICTION")
    print("=" * 70)

    # --------------------------------------------------------
    # Check command-line argument
    # --------------------------------------------------------

    if len(sys.argv) < 2:

        print("\nUsage:")

        print(
            'python predict_body_part.py "path\\to\\xray.dcm"'
        )

        sys.exit(1)

    image_path = sys.argv[1]

    # --------------------------------------------------------
    # Check image
    # --------------------------------------------------------

    if not os.path.exists(
        image_path
    ):

        print(
            "\nERROR: File not found:"
        )

        print(
            image_path
        )

        sys.exit(1)

    # --------------------------------------------------------
    # Check model
    # --------------------------------------------------------

    if not os.path.exists(
        MODEL_PATH
    ):

        print(
            "\nERROR: Model not found:"
        )

        print(
            MODEL_PATH
        )

        sys.exit(1)

    # --------------------------------------------------------
    # Information
    # --------------------------------------------------------

    print("\nImage:")
    print(image_path)

    print(
        f"\nDevice: {DEVICE}"
    )

    print(
        f"Multi-label threshold: {THRESHOLD}"
    )

    # --------------------------------------------------------
    # Load model
    # --------------------------------------------------------

    print(
        "\nLoading model..."
    )

    model = load_model()

    print(
        "Model loaded successfully."
    )

    # --------------------------------------------------------
    # Prediction
    # --------------------------------------------------------

    print(
        "\nRunning prediction..."
    )

    probabilities = predict(
        model,
        image_path
    )

    # ========================================================
    # RANK ALL PREDICTIONS
    # ========================================================

    ranked = sorted(
        enumerate(probabilities),
        key=lambda x: x[1],
        reverse=True
    )

    # ========================================================
    # ALL PREDICTIONS
    # ========================================================

    print(
        "\n" + "=" * 70
    )

    print(
        "ALL BODY-PART PREDICTIONS"
    )

    print(
        "=" * 70
    )

    for class_id, probability in ranked:

        print(
            f"{class_id:2d} "
            f"{BODY_PARTS[class_id]:20s}"
            f"{probability * 100:7.2f}%"
        )

    # ========================================================
    # MULTI-LABEL PREDICTIONS
    # ========================================================

    predicted_classes = [

        (class_id, probability)

        for class_id, probability
        in enumerate(probabilities)

        if probability >= THRESHOLD
    ]

    predicted_classes = sorted(
        predicted_classes,
        key=lambda x: x[1],
        reverse=True
    )

    print(
        "\n" + "=" * 70
    )

    print(
        f"MULTI-LABEL PREDICTIONS"
    )

    print(
        f"Threshold: {THRESHOLD}"
    )

    print(
        "=" * 70
    )

    if predicted_classes:

        for class_id, probability in predicted_classes:

            print(
                f"{class_id:2d} "
                f"{BODY_PARTS[class_id]:20s}"
                f"{probability * 100:7.2f}%"
            )

    else:

        print(
            "No body part crossed the threshold."
        )

    # ========================================================
    # PRIMARY BODY PART
    # ========================================================

    primary_id = ranked[0][0]

    primary_probability = ranked[0][1]

    print(
        "\n" + "=" * 70
    )

    print(
        "PRIMARY BODY PART"
    )

    print(
        "=" * 70
    )

    print(
        f"Class ID   : {primary_id}"
    )

    print(
        f"Body Part  : {BODY_PARTS[primary_id]}"
    )

    print(
        f"Confidence : "
        f"{primary_probability * 100:.2f}%"
    )

    print(
        "=" * 70
    )

    # ========================================================
    # SUMMARY
    # ========================================================

    print(
        "\nSUMMARY"
    )

    print(
        "-" * 70
    )

    print(
        f"Primary prediction : "
        f"{BODY_PARTS[primary_id]}"
    )

    print(
        f"Primary confidence : "
        f"{primary_probability * 100:.2f}%"
    )

    print(
        f"Threshold          : "
        f"{THRESHOLD}"
    )

    print(
        f"Multi-label count  : "
        f"{len(predicted_classes)}"
    )

    print(
        "=" * 70
    )


# ============================================================
# RUN
# ============================================================

if __name__ == "__main__":

    main()