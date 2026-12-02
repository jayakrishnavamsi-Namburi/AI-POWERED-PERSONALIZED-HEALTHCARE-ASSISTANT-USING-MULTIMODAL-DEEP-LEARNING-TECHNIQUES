import os
import sys

import torch
import torch.nn as nn

from PIL import Image, ImageFile

from torchvision import transforms
from torchvision.models import resnet18


# ============================================================
# ALLOW TRUNCATED IMAGES
# ============================================================

ImageFile.LOAD_TRUNCATED_IMAGES = True


# ============================================================
# CONFIGURATION
# ============================================================

MODEL_PATH = r"models\fracture_resnet18.pth"

IMAGE_SIZE = 224


# ============================================================
# DEVICE
# ============================================================

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)


# ============================================================
# IMAGE TRANSFORM
# ============================================================

transform = transforms.Compose([

    transforms.Resize(
        (IMAGE_SIZE, IMAGE_SIZE)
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
])


# ============================================================
# LOAD MODEL
# ============================================================

def load_model():

    print()
    print("=" * 60)
    print("LOADING FRACTURE MODEL")
    print("=" * 60)

    if not os.path.exists(MODEL_PATH):

        print()
        print("ERROR: Model file not found:")
        print(MODEL_PATH)

        sys.exit(1)


    # Create ResNet18

    model = resnet18(
        weights=None
    )


    # Same architecture used during training

    model.fc = nn.Linear(
        model.fc.in_features,
        1
    )


    # Load trained weights

    state_dict = torch.load(
        MODEL_PATH,
        map_location=DEVICE
    )


    model.load_state_dict(
        state_dict
    )


    model = model.to(
        DEVICE
    )


    model.eval()


    print()
    print("Model loaded successfully.")

    print(
        "Device:",
        DEVICE
    )

    return model


# ============================================================
# PREDICT
# ============================================================

def predict_fracture(
    model,
    image_path
):

    print()
    print("=" * 60)
    print("LOADING IMAGE")
    print("=" * 60)

    print()
    print("Image:")
    print(image_path)


    if not os.path.exists(image_path):

        print()
        print("ERROR: Image not found.")

        sys.exit(1)


    try:

        image = Image.open(
            image_path
        ).convert("RGB")

    except Exception as e:

        print()
        print("ERROR: Could not open image.")

        print(e)

        sys.exit(1)


    # Transform image

    image_tensor = transform(
        image
    )


    # Add batch dimension

    image_tensor = image_tensor.unsqueeze(
        0
    )


    image_tensor = image_tensor.to(
        DEVICE
    )


    # --------------------------------------------------------
    # MODEL PREDICTION
    # --------------------------------------------------------

    with torch.no_grad():

        logit = model(
            image_tensor
        ).squeeze()


        probability_not_fractured = torch.sigmoid(
            logit
        ).item()


    # --------------------------------------------------------
    # IMPORTANT
    #
    # Training mapping:
    #
    # fractured     = 0
    # not fractured = 1
    #
    # Therefore sigmoid gives probability of
    # "not fractured".
    #
    # So:
    #
    # fracture probability =
    # 1 - not fractured probability
    # --------------------------------------------------------

    probability_fractured = (
        1.0 -
        probability_not_fractured
    )


    # --------------------------------------------------------
    # PREDICTION
    # --------------------------------------------------------

    if probability_fractured >= 0.5:

        prediction = "FRACTURED"

        confidence = (
            probability_fractured
            * 100
        )

    else:

        prediction = "NOT FRACTURED"

        confidence = (
            probability_not_fractured
            * 100
        )


    # ========================================================
    # RESULT
    # ========================================================

    print()
    print("=" * 60)
    print("FRACTURE DETECTION RESULT")
    print("=" * 60)

    print()

    print(
        f"Prediction : {prediction}"
    )

    print(
        f"Confidence : {confidence:.2f}%"
    )

    print()

    print(
        f"Fracture Probability     : "
        f"{probability_fractured * 100:.2f}%"
    )

    print(
        f"Not Fracture Probability : "
        f"{probability_not_fractured * 100:.2f}%"
    )

    print()
    print("=" * 60)


# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":

    # --------------------------------------------------------
    # CHECK COMMAND LINE ARGUMENT
    # --------------------------------------------------------

    if len(sys.argv) < 2:

        print()
        print("=" * 60)
        print("FRACTURE PREDICTION")
        print("=" * 60)

        print()
        print(
            "Usage:"
        )

        print()

        print(
            'python predict_fracture.py ".\\test_images\\hand.jpg"'
        )

        print()

        sys.exit(1)


    image_path = sys.argv[1]


    # --------------------------------------------------------
    # LOAD MODEL
    # --------------------------------------------------------

    model = load_model()


    # --------------------------------------------------------
    # PREDICT
    # --------------------------------------------------------

    predict_fracture(
        model,
        image_path
    )