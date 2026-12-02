import os
import json

import numpy as np
import pandas as pd
import torch
import torch.nn as nn

from PIL import ImageFile
from torchvision import datasets, transforms
from torchvision.models import resnet18
from torch.utils.data import DataLoader


# ============================================================
# CONFIGURATION
# ============================================================

ImageFile.LOAD_TRUNCATED_IMAGES = True


# ------------------------------------------------------------
# Device
# ------------------------------------------------------------

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)


# ------------------------------------------------------------
# Model
# ------------------------------------------------------------

MODEL_PATH = r"models\fracture_resnet18.pth"


# ------------------------------------------------------------
# Validation dataset
# ------------------------------------------------------------

VAL_DIR = (
    r"fracture_dataset\archive (1)"
    r"\Bone_Fracture_Binary_Classification"
    r"\Bone_Fracture_Binary_Classification"
    r"\val"
)


# ------------------------------------------------------------
# Output
# ------------------------------------------------------------

RESULTS_DIR = r"results"

CSV_OUTPUT = os.path.join(
    RESULTS_DIR,
    "fracture_threshold_results.csv"
)

JSON_OUTPUT = os.path.join(
    RESULTS_DIR,
    "best_fracture_threshold.json"
)


# ------------------------------------------------------------
# Image size
# ------------------------------------------------------------

IMAGE_SIZE = 224


# ------------------------------------------------------------
# Batch size
# ------------------------------------------------------------

BATCH_SIZE = 32


# ------------------------------------------------------------
# Number of workers
# ------------------------------------------------------------

NUM_WORKERS = 0


# ============================================================
# CREATE OUTPUT DIRECTORY
# ============================================================

os.makedirs(
    RESULTS_DIR,
    exist_ok=True
)


# ============================================================
# CHECK FILES
# ============================================================

print()
print("=" * 70)
print("MODEL 2 — FRACTURE THRESHOLD OPTIMIZATION")
print("=" * 70)

print()

print(
    f"Device: {DEVICE}"
)

print()


if not os.path.exists(
    MODEL_PATH
):

    print(
        "ERROR: Model not found:"
    )

    print(
        MODEL_PATH
    )

    raise SystemExit(1)


if not os.path.exists(
    VAL_DIR
):

    print(
        "ERROR: Validation dataset not found:"
    )

    print(
        VAL_DIR
    )

    raise SystemExit(1)


# ============================================================
# TRANSFORM
# ============================================================
#
# EXACTLY MATCH MODEL 2 VALIDATION PREPROCESSING:
#
# Resize
# ToTensor
# ImageNet Normalize
#
# ============================================================

val_transform = transforms.Compose([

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
# LOAD VALIDATION DATASET
# ============================================================

print(
    "Loading validation dataset..."
)

dataset = datasets.ImageFolder(
    VAL_DIR,
    transform=val_transform
)


print()

print(
    "ImageFolder class mapping:"
)

print(
    dataset.class_to_idx
)

print()

print(
    f"Validation images: {len(dataset)}"
)


# ============================================================
# VERIFY CLASS MAPPING
# ============================================================

expected_classes = {
    "fractured": 0,
    "not fractured": 1
}


if dataset.class_to_idx != expected_classes:

    print()
    print(
        "WARNING: Class mapping is different "
        "from the expected mapping!"
    )

    print(
        "Expected:"
    )

    print(
        expected_classes
    )

    print(
        "Found:"
    )

    print(
        dataset.class_to_idx
    )

    print()

    raise SystemExit(
        "Stopping to prevent incorrect label mapping."
    )


# ============================================================
# DATALOADER
# ============================================================

loader = DataLoader(
    dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=NUM_WORKERS
)


# ============================================================
# CREATE MODEL
# ============================================================

print()

print(
    "Loading Model 2..."
)


model = resnet18(
    weights=None
)


model.fc = nn.Linear(
    model.fc.in_features,
    1
)


# ============================================================
# LOAD WEIGHTS
# ============================================================

checkpoint = torch.load(
    MODEL_PATH,
    map_location=DEVICE
)


model.load_state_dict(
    checkpoint
)


model = model.to(
    DEVICE
)


model.eval()


print(
    "✓ Model 2 loaded successfully."
)


# ============================================================
# RUN VALIDATION PREDICTIONS
# ============================================================

print()

print("=" * 70)
print("RUNNING VALIDATION PREDICTIONS")
print("=" * 70)

print()


all_fracture_probabilities = []

all_actual_labels = []


total = len(dataset)

processed = 0


with torch.no_grad():

    for batch_images, batch_labels in loader:

        batch_images = batch_images.to(
            DEVICE
        )

        # ----------------------------------------------------
        # Model output
        # ----------------------------------------------------

        logits = model(
            batch_images
        ).squeeze(1)

        sigmoid_values = torch.sigmoid(
            logits
        )

        # ----------------------------------------------------
        # IMPORTANT:
        #
        # class 0 = fractured
        # class 1 = not fractured
        #
        # sigmoid represents class 1:
        # NOT FRACTURED
        #
        # Therefore:
        #
        # fracture probability =
        # 1 - sigmoid
        # ----------------------------------------------------

        fracture_probabilities = (
            1.0 -
            sigmoid_values
        )


        all_fracture_probabilities.extend(
            fracture_probabilities.cpu().numpy()
        )


        all_actual_labels.extend(
            batch_labels.cpu().numpy()
        )


        processed += len(
            batch_labels
        )


        percentage = (
            processed /
            total *
            100
        )


        print(
            f"\rProgress: "
            f"{percentage:6.2f}%",
            end=""
        )


print()

print()

print(
    "✓ Validation predictions completed."
)


# ============================================================
# CONVERT TO NUMPY
# ============================================================

probabilities = np.array(
    all_fracture_probabilities
)


actual_class_indices = np.array(
    all_actual_labels
)


# ============================================================
# CONVERT LABELS
# ============================================================
#
# ImageFolder:
#
# 0 = fractured
# 1 = not fractured
#
# For our evaluation:
#
# 1 = fractured
# 0 = not fractured
#
# ============================================================

actual = (
    actual_class_indices == 0
).astype(
    int
)


# ============================================================
# METRIC FUNCTION
# ============================================================

def calculate_metrics(
    actual,
    predicted
):

    tp = np.sum(
        (actual == 1) &
        (predicted == 1)
    )

    tn = np.sum(
        (actual == 0) &
        (predicted == 0)
    )

    fp = np.sum(
        (actual == 0) &
        (predicted == 1)
    )

    fn = np.sum(
        (actual == 1) &
        (predicted == 0)
    )


    # --------------------------------------------------------
    # Accuracy
    # --------------------------------------------------------

    accuracy = (
        (tp + tn) /
        len(actual)
    )


    # --------------------------------------------------------
    # Precision
    # --------------------------------------------------------

    if (
        tp + fp
    ) > 0:

        precision = (
            tp /
            (tp + fp)
        )

    else:

        precision = 0.0


    # --------------------------------------------------------
    # Recall
    # --------------------------------------------------------

    if (
        tp + fn
    ) > 0:

        recall = (
            tp /
            (tp + fn)
        )

    else:

        recall = 0.0


    # --------------------------------------------------------
    # F1
    # --------------------------------------------------------

    if (
        precision + recall
    ) > 0:

        f1 = (
            2 *
            precision *
            recall /
            (
                precision +
                recall
            )
        )

    else:

        f1 = 0.0


    return {
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "tp": int(tp),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn)
    }


# ============================================================
# TEST THRESHOLDS
# ============================================================

print()

print("=" * 70)
print("TESTING FRACTURE THRESHOLDS")
print("=" * 70)

print()


thresholds = np.arange(
    0.10,
    0.91,
    0.01
)


results = []


for threshold in thresholds:

    predicted = (
        probabilities >= threshold
    ).astype(
        int
    )


    metrics = calculate_metrics(
        actual,
        predicted
    )


    results.append(
        {
            "threshold": threshold,
            **metrics
        }
    )


# ============================================================
# CREATE DATAFRAME
# ============================================================

results_df = pd.DataFrame(
    results
)


# ============================================================
# FIND BEST THRESHOLD BY F1
# ============================================================

best_index = results_df[
    "f1"
].idxmax()


best_row = results_df.loc[
    best_index
]


best_threshold = float(
    best_row["threshold"]
)


# ============================================================
# PRINT ALL THRESHOLDS
# ============================================================

print(
    f"{'Threshold':>10} "
    f"{'Accuracy':>10} "
    f"{'Precision':>10} "
    f"{'Recall':>10} "
    f"{'F1':>10} "
    f"{'FP':>6} "
    f"{'FN':>6}"
)

print(
    "-" * 75
)


for _, row in results_df.iterrows():

    print(
        f"{row['threshold']:10.2f} "
        f"{row['accuracy'] * 100:9.2f}% "
        f"{row['precision'] * 100:9.2f}% "
        f"{row['recall'] * 100:9.2f}% "
        f"{row['f1'] * 100:9.2f}% "
        f"{int(row['fp']):6d} "
        f"{int(row['fn']):6d}"
    )


# ============================================================
# SAVE ALL RESULTS
# ============================================================

results_df.to_csv(
    CSV_OUTPUT,
    index=False
)


# ============================================================
# BEST THRESHOLD METRICS
# ============================================================

best_metrics = calculate_metrics(
    actual,
    (
        probabilities >=
        best_threshold
    ).astype(int)
)


# ============================================================
# SAVE BEST THRESHOLD
# ============================================================

best_config = {

    "best_threshold": best_threshold,

    "selection_metric": "F1",

    "validation_images": len(dataset),

    "accuracy": best_metrics["accuracy"],

    "precision": best_metrics["precision"],

    "recall": best_metrics["recall"],

    "f1": best_metrics["f1"],

    "true_positive": best_metrics["tp"],

    "true_negative": best_metrics["tn"],

    "false_positive": best_metrics["fp"],

    "false_negative": best_metrics["fn"],

    "model_path": MODEL_PATH,

    "validation_path": VAL_DIR
}


with open(
    JSON_OUTPUT,
    "w"
) as f:

    json.dump(
        best_config,
        f,
        indent=4
    )


# ============================================================
# FINAL RESULT
# ============================================================

print()

print("=" * 70)
print("BEST FRACTURE THRESHOLD")
print("=" * 70)

print()

print(
    f"Best Threshold : "
    f"{best_threshold:.2f}"
)

print()

print(
    f"Validation Accuracy  : "
    f"{best_metrics['accuracy'] * 100:.2f}%"
)

print(
    f"Validation Precision  : "
    f"{best_metrics['precision'] * 100:.2f}%"
)

print(
    f"Validation Recall     : "
    f"{best_metrics['recall'] * 100:.2f}%"
)

print(
    f"Validation F1         : "
    f"{best_metrics['f1'] * 100:.2f}%"
)

print()

print(
    f"True Positive         : "
    f"{best_metrics['tp']}"
)

print(
    f"True Negative         : "
    f"{best_metrics['tn']}"
)

print(
    f"False Positive        : "
    f"{best_metrics['fp']}"
)

print(
    f"False Negative        : "
    f"{best_metrics['fn']}"
)


# ============================================================
# OUTPUT FILES
# ============================================================

print()

print("=" * 70)
print("FILES SAVED")
print("=" * 70)

print()

print(
    CSV_OUTPUT
)

print(
    JSON_OUTPUT
)

print()

print("=" * 70)
print("DONE")
print("=" * 70)