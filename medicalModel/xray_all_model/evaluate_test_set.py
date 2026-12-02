import os
import numpy as np
import pandas as pd
import torch
import torch.nn as nn

from torch.utils.data import DataLoader
from torchvision.models import resnet18

from dataset import (
    XRayDataset,
    transform,
    NUM_CLASSES,
    BODY_PARTS
)

from sklearn.metrics import (
    precision_recall_fscore_support,
    accuracy_score
)


# ============================================================
# CONFIG
# ============================================================

TEST_CSV = "dataset/test_split.csv"

MODEL_PATH = "models/body_part_resnet18.pth"

BATCH_SIZE = 16

THRESHOLD = 0.80

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available()
    else "cpu"
)


# ============================================================
# MODEL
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
# LOAD MODEL
# ============================================================

def load_model():

    model = create_model()

    checkpoint = torch.load(
        MODEL_PATH,
        map_location=DEVICE
    )

    model.load_state_dict(
        checkpoint
    )

    model.to(DEVICE)

    model.eval()

    return model


# ============================================================
# PARSE LABELS
# ============================================================

def parse_labels(target):

    labels = []

    for value in str(target).strip().split():

        class_id = int(value)

        if 0 <= class_id < NUM_CLASSES:

            labels.append(class_id)

    return labels


# ============================================================
# PRIMARY LABEL
# ============================================================

def get_primary_label(target):

    labels = parse_labels(target)

    if len(labels) == 0:

        return -1

    return labels[0]


# ============================================================
# MAIN
# ============================================================

print("=" * 70)
print("FINAL UNSEEN TEST SET EVALUATION")
print("=" * 70)

print()

print("Device:", DEVICE)

print("Test CSV:", TEST_CSV)

print("Model:", MODEL_PATH)

print("Threshold:", THRESHOLD)


# ============================================================
# CHECK FILES
# ============================================================

if not os.path.exists(TEST_CSV):

    print()
    print("ERROR: Test CSV not found:")
    print(TEST_CSV)

    raise SystemExit


if not os.path.exists(MODEL_PATH):

    print()
    print("ERROR: Model not found:")
    print(MODEL_PATH)

    raise SystemExit


# ============================================================
# LOAD DATASET
# ============================================================

print()
print("Loading unseen test dataset...")

test_dataset = XRayDataset(
    TEST_CSV,
    transform=transform
)

print(
    "Test images:",
    len(test_dataset)
)


test_loader = DataLoader(
    test_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=0
)


# ============================================================
# LOAD MODEL
# ============================================================

print()
print("Loading trained model...")

model = load_model()

print(
    "Model loaded successfully."
)


# ============================================================
# PREDICTION
# ============================================================

print()
print("Running predictions on unseen test images...")

all_probabilities = []

all_targets = []

with torch.no_grad():

    for images, labels in test_loader:

        images = images.to(DEVICE)

        outputs = model(images)

        probabilities = torch.sigmoid(
            outputs
        )

        all_probabilities.append(
            probabilities.cpu().numpy()
        )

        all_targets.append(
            labels.numpy()
        )


probabilities = np.concatenate(
    all_probabilities,
    axis=0
)

targets = np.concatenate(
    all_targets,
    axis=0
)


# ============================================================
# MULTI-LABEL PREDICTIONS
# ============================================================

predictions = (
    probabilities >= THRESHOLD
).astype(int)


# ============================================================
# MULTI-LABEL METRICS
# ============================================================

precision_macro, recall_macro, f1_macro, _ = \
    precision_recall_fscore_support(
        targets,
        predictions,
        average="macro",
        zero_division=0
    )


precision_micro, recall_micro, f1_micro, _ = \
    precision_recall_fscore_support(
        targets,
        predictions,
        average="micro",
        zero_division=0
    )


# ============================================================
# PRIMARY BODY PART
# ============================================================

primary_correct = 0

primary_predictions = []

primary_actuals = []

primary_confidences = []


for i in range(len(probabilities)):

    predicted_id = int(
        np.argmax(
            probabilities[i]
        )
    )

    actual_id = int(
        np.argmax(
            targets[i]
        )
    )

    confidence = float(
        probabilities[i][predicted_id]
    )

    primary_predictions.append(
        predicted_id
    )

    primary_actuals.append(
        actual_id
    )

    primary_confidences.append(
        confidence
    )

    if predicted_id == actual_id:

        primary_correct += 1


primary_accuracy = (
    primary_correct /
    len(probabilities)
)


# ============================================================
# RESULTS
# ============================================================

print()
print("=" * 70)
print("FINAL UNSEEN TEST RESULTS")
print("=" * 70)

print()

print(
    f"Test images:       {len(probabilities)}"
)

print(
    f"Threshold:         {THRESHOLD:.2f}"
)

print()

print(
    f"Macro Precision:   {precision_macro:.4f}"
)

print(
    f"Macro Recall:      {recall_macro:.4f}"
)

print(
    f"Macro F1:          {f1_macro:.4f}"
)

print()

print(
    f"Micro Precision:   {precision_micro:.4f}"
)

print(
    f"Micro Recall:      {recall_micro:.4f}"
)

print(
    f"Micro F1:          {f1_micro:.4f}"
)

print()

print("=" * 70)
print("PRIMARY BODY-PART PERFORMANCE")
print("=" * 70)

print()

print(
    f"Correct:           {primary_correct}"
)

print(
    f"Wrong:             "
    f"{len(probabilities) - primary_correct}"
)

print(
    f"Primary Accuracy:  "
    f"{primary_accuracy:.4f}"
)

print(
    f"Primary Accuracy:  "
    f"{primary_accuracy * 100:.2f}%"
)


# ============================================================
# PER CLASS
# ============================================================

print()
print("=" * 70)
print("PER-CLASS TEST METRICS")
print("=" * 70)

print()

precision, recall, f1, support = \
    precision_recall_fscore_support(
        targets,
        predictions,
        average=None,
        zero_division=0
    )


for class_id in range(NUM_CLASSES):

    print(
        f"{class_id:2d} "
        f"{BODY_PARTS[class_id]:20s} "
        f"Precision: {precision[class_id]:.3f} "
        f"Recall: {recall[class_id]:.3f} "
        f"F1: {f1[class_id]:.3f} "
        f"Support: {int(support[class_id])}"
    )


# ============================================================
# SAVE RESULTS
# ============================================================

results = []

test_df = pd.read_csv(
    TEST_CSV
)


for i in range(len(test_df)):

    actual_ids = [
        class_id
        for class_id in range(NUM_CLASSES)
        if targets[i][class_id] == 1
    ]

    predicted_ids = [
        class_id
        for class_id in range(NUM_CLASSES)
        if predictions[i][class_id] == 1
    ]

    primary_id = primary_predictions[i]

    results.append({

        "image_path":
            test_df.iloc[i]["image_path"],

        "actual":
            ", ".join(
                BODY_PARTS[x]
                for x in actual_ids
            ),

        "predicted":
            ", ".join(
                BODY_PARTS[x]
                for x in predicted_ids
            ),

        "primary_actual":
            BODY_PARTS[
                primary_actuals[i]
            ],

        "primary_predicted":
            BODY_PARTS[
                primary_id
            ],

        "confidence":
            primary_confidences[i],

        "correct":
            primary_actuals[i] == primary_id

    })


results_df = pd.DataFrame(
    results
)


results_df.to_csv(
    "test_predictions.csv",
    index=False
)


# ============================================================
# FINAL
# ============================================================

print()
print("=" * 70)
print("FINAL TEST EVALUATION COMPLETE")
print("=" * 70)

print()

print(
    "Results saved to:"
)

print(
    "test_predictions.csv"
)

print()

print(
    "IMPORTANT:"
)

print(
    "This test set was not used for training."
)

print(
    "This test set was not used for threshold optimization."
)

print()

print("=" * 70)