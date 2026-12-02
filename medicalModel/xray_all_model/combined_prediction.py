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

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

IMAGE_SIZE = 224


# ============================================================
# MODEL PATHS
# ============================================================

BODY_PART_MODEL_PATH = (
    r"models\body_part_resnet18.pth"
)

# IMPORTANT:
# Old fracture_resnet18.pth has been removed
# from the combined pipeline.
#
# We now use the FracAtlas Model 2-v2.

FRACATLAS_FRACTURE_MODEL_PATH = (
    r"models\fracture_fracatlas_resnet18.pth"
)


# ============================================================
# MODEL 2 THRESHOLD
# ============================================================

# Selected ONLY from the FracAtlas validation set.

FRACTURE_THRESHOLD = 0.55


# ============================================================
# BODY PART CLASSES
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

NUM_BODY_PARTS = len(BODY_PARTS)


# ============================================================
# MODEL 1 THRESHOLD
# ============================================================

BODY_PART_THRESHOLD = 0.80


# ============================================================
# MODEL 1 TRANSFORM
# ============================================================

# Model 1 was trained with:
#
# Resize(224,224)
# ToTensor()
#
# WITHOUT ImageNet normalization.

body_transform = transforms.Compose([

    transforms.Resize(
        (IMAGE_SIZE, IMAGE_SIZE)
    ),

    transforms.ToTensor()

])


# ============================================================
# MODEL 2 TRANSFORM
# ============================================================

# FracAtlas Model 2-v2 was trained with
# ImageNet normalization.

fracture_transform = transforms.Compose([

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
# LOAD MODEL 1
# ============================================================

def load_body_part_model():

    print()
    print("=" * 70)
    print("LOADING MODEL 1 - BODY PART")
    print("=" * 70)

    if not os.path.exists(
        BODY_PART_MODEL_PATH
    ):

        print()
        print(
            "ERROR: Body-part model not found:"
        )

        print(
            BODY_PART_MODEL_PATH
        )

        sys.exit(1)


    model = resnet18(
        weights=None
    )


    model.fc = nn.Linear(
        model.fc.in_features,
        NUM_BODY_PARTS
    )


    state_dict = torch.load(
        BODY_PART_MODEL_PATH,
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
    print(
        "✓ Body-part model loaded."
    )

    print(
        "Classes:",
        NUM_BODY_PARTS
    )

    return model


# ============================================================
# LOAD MODEL 2 - FRACATLAS
# ============================================================

def load_fracatlas_fracture_model():

    print()
    print("=" * 70)
    print("LOADING MODEL 2 - FRACATLAS FRACTURE")
    print("=" * 70)

    if not os.path.exists(
        FRACATLAS_FRACTURE_MODEL_PATH
    ):

        print()
        print(
            "ERROR: FracAtlas fracture model not found:"
        )

        print(
            FRACATLAS_FRACTURE_MODEL_PATH
        )

        sys.exit(1)


    # --------------------------------------------------------
    # Load checkpoint
    # --------------------------------------------------------

    checkpoint = torch.load(

        FRACATLAS_FRACTURE_MODEL_PATH,

        map_location=DEVICE,

        weights_only=False

    )


    # --------------------------------------------------------
    # Create same ResNet18 architecture
    # --------------------------------------------------------

    model = resnet18(
        weights=None
    )


    model.fc = nn.Linear(
        model.fc.in_features,
        1
    )


    # --------------------------------------------------------
    # Load trained weights
    # --------------------------------------------------------

    model.load_state_dict(
        checkpoint["model_state_dict"]
    )


    model = model.to(
        DEVICE
    )

    model.eval()


    print()
    print(
        "✓ FracAtlas fracture model loaded."
    )

    print(
        "Model: ResNet18"
    )

    print(
        "Dataset: FracAtlas"
    )

    print(
        f"Threshold: {FRACTURE_THRESHOLD:.2f}"
    )

    return model


# ============================================================
# LOAD IMAGE
# ============================================================

def load_image(
    image_path
):

    if not os.path.exists(
        image_path
    ):

        print()

        print(
            "ERROR: Image not found:"
        )

        print(
            image_path
        )

        sys.exit(1)


    try:

        image = Image.open(
            image_path
        )

        # ResNet requires 3 channels.

        image = image.convert(
            "RGB"
        )


    except Exception as e:

        print()

        print(
            "ERROR: Could not open image."
        )

        print(e)

        sys.exit(1)


    return image


# ============================================================
# MODEL 1 - BODY PART PREDICTION
# ============================================================

def predict_body_part(
    model,
    image
):

    image_tensor = body_transform(
        image
    )


    image_tensor = image_tensor.unsqueeze(
        0
    )


    image_tensor = image_tensor.to(
        DEVICE
    )


    with torch.no_grad():

        logits = model(
            image_tensor
        )


        probabilities = torch.sigmoid(
            logits
        )[0]


    # --------------------------------------------------------
    # PRIMARY BODY PART
    # --------------------------------------------------------

    top_probability, top_index = torch.max(
        probabilities,
        dim=0
    )


    primary_body_part = BODY_PARTS[
        top_index.item()
    ]


    primary_confidence = (
        top_probability.item()
        * 100
    )


    # --------------------------------------------------------
    # THRESHOLD BODY PARTS
    # --------------------------------------------------------

    threshold_predictions = []


    for index, probability in enumerate(
        probabilities
    ):

        if probability.item() >= BODY_PART_THRESHOLD:

            threshold_predictions.append(

                (
                    BODY_PARTS[index],

                    probability.item() * 100

                )

            )


    # --------------------------------------------------------
    # TOP 5
    # --------------------------------------------------------

    top_k = min(
        5,
        NUM_BODY_PARTS
    )


    top_values, top_indices = torch.topk(
        probabilities,
        top_k
    )


    top_predictions = []


    for value, index in zip(
        top_values,
        top_indices
    ):

        top_predictions.append(

            (
                BODY_PARTS[index.item()],

                value.item() * 100

            )

        )


    return (

        primary_body_part,

        primary_confidence,

        threshold_predictions,

        top_predictions

    )


# ============================================================
# MODEL 2 - FRACATLAS FRACTURE PREDICTION
# ============================================================

def predict_fracatlas_fracture(
    model,
    image
):

    image_tensor = fracture_transform(
        image
    )


    image_tensor = image_tensor.unsqueeze(
        0
    )


    image_tensor = image_tensor.to(
        DEVICE
    )


    with torch.no_grad():

        logit = model(
            image_tensor
        ).squeeze()


        # IMPORTANT:
        #
        # FracAtlas Model 2-v2:
        #
        # 0 = NOT FRACTURED
        # 1 = FRACTURED
        #
        # Therefore sigmoid(logit)
        # directly gives fracture probability.

        fracture_probability = (
            torch.sigmoid(
                logit
            ).item()
        )


    not_fracture_probability = (
        1.0 -
        fracture_probability
    )


    # --------------------------------------------------------
    # FINAL CLASS
    # --------------------------------------------------------

    if (
        fracture_probability
        >= FRACTURE_THRESHOLD
    ):

        prediction = "FRACTURED"

        confidence = (
            fracture_probability
            * 100
        )

    else:

        prediction = "NOT FRACTURED"

        confidence = (
            not_fracture_probability
            * 100
        )


    return (

        prediction,

        confidence,

        fracture_probability,

        not_fracture_probability

    )


# ============================================================
# COMBINED PREDICTION
# ============================================================

def run_combined_prediction(

    body_model,

    fracture_model,

    image_path

):

    # ========================================================
    # LOAD IMAGE
    # ========================================================

    print()

    print("=" * 70)

    print(
        "LOADING X-RAY IMAGE"
    )

    print("=" * 70)

    print()

    print(
        "Image:",
        image_path
    )


    image = load_image(
        image_path
    )


    # ========================================================
    # MODEL 1
    # ========================================================

    print()

    print("=" * 70)

    print(
        "MODEL 1 — BODY PART DETECTION"
    )

    print("=" * 70)


    (

        body_part,

        body_confidence,

        threshold_predictions,

        top_predictions

    ) = predict_body_part(

        body_model,

        image

    )


    print()

    print(
        f"Predicted Body Part : "
        f"{body_part}"
    )

    print(
        f"Confidence          : "
        f"{body_confidence:.2f}%"
    )


    # --------------------------------------------------------
    # THRESHOLD RESULTS
    # --------------------------------------------------------

    print()

    print(
        f"Body-part threshold : "
        f"{BODY_PART_THRESHOLD:.2f}"
    )


    if len(
        threshold_predictions
    ) > 0:

        print()

        print(
            "Body Parts Above Threshold:"
        )


        for name, probability in (
            threshold_predictions
        ):

            print(

                f"  {name:20s} "
                f"{probability:6.2f}%"

            )

    else:

        print()

        print(
            "No body part passed threshold."
        )


    # --------------------------------------------------------
    # TOP 5
    # --------------------------------------------------------

    print()

    print(
        "Top Body-Part Predictions:"
    )


    for rank, (

        name,

        probability

    ) in enumerate(

        top_predictions,

        start=1

    ):

        print(

            f"{rank}. "
            f"{name:20s} "
            f"{probability:6.2f}%"

        )


    # ========================================================
    # MODEL 2 - FRACATLAS
    # ========================================================

    print()

    print("=" * 70)

    print(
        "MODEL 2 — FRACATLAS FRACTURE DETECTION"
    )

    print("=" * 70)


    (

        fracture_prediction,

        fracture_confidence,

        fracture_probability,

        not_fracture_probability

    ) = predict_fracatlas_fracture(

        fracture_model,

        image

    )


    print()

    print(
        f"Prediction : "
        f"{fracture_prediction}"
    )

    print(
        f"Confidence : "
        f"{fracture_confidence:.2f}%"
    )


    print()

    print(
        f"Fracture Probability     : "
        f"{fracture_probability * 100:.2f}%"
    )

    print(
        f"Not Fracture Probability : "
        f"{not_fracture_probability * 100:.2f}%"
    )

    print()

    print(
        f"Decision Threshold       : "
        f"{FRACTURE_THRESHOLD:.2f}"
    )


    # ========================================================
    # FINAL COMBINED RESULT
    # ========================================================

    print()

    print("=" * 70)

    print(
        "             FINAL COMBINED RESULT"
    )

    print("=" * 70)


    print()

    print(
        f"BODY PART   : "
        f"{body_part}"
    )

    print(
        f"CONFIDENCE  : "
        f"{body_confidence:.2f}%"
    )


    print()

    print(
        f"FRACTURE    : "
        f"{fracture_prediction}"
    )

    print(
        f"CONFIDENCE  : "
        f"{fracture_confidence:.2f}%"
    )


    print()


    # ========================================================
    # COMBINED STATEMENT
    # ========================================================

    if (
        fracture_prediction ==
        "FRACTURED"
    ):

        print(

            f"RESULT      : "
            f"Fracture suspected in "
            f"{body_part}."

        )

    else:

        print(

            f"RESULT      : "
            f"No fracture detected by "
            f"the model in {body_part}."

        )


    # ========================================================
    # MODEL 3 PLACEHOLDER
    # ========================================================

    print()

    print(
        "LOCALIZATION : "
        "Not available yet."
    )

    print(
        "Model 3 will identify the "
        "specific fracture location."
    )


    # ========================================================
    # DISCLAIMER
    # ========================================================

    print()

    print("=" * 70)

    print(
        "NOTE: This is an AI research/"
        "decision-support result."
    )

    print(
        "It is not a definitive medical diagnosis."
    )

    print("=" * 70)


# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":

    print()

    print("=" * 70)

    print(
        "       COMBINED X-RAY ANALYSIS"
    )

    print(
        "       MODEL 1 + FRACATLAS MODEL 2"
    )

    print("=" * 70)


    # --------------------------------------------------------
    # COMMAND LINE ARGUMENT
    # --------------------------------------------------------

    if len(sys.argv) < 2:

        print()

        print(
            "Usage:"
        )

        print()

        print(

            'python combined_prediction.py '
            '".\\test_images\\hand.jpg"'

        )

        print()

        sys.exit(1)


    image_path = sys.argv[1]


    # --------------------------------------------------------
    # LOAD MODELS
    # --------------------------------------------------------

    body_model = (
        load_body_part_model()
    )


    fracture_model = (
        load_fracatlas_fracture_model()
    )


    # --------------------------------------------------------
    # RUN PIPELINE
    # --------------------------------------------------------

    run_combined_prediction(

        body_model,

        fracture_model,

        image_path

    )