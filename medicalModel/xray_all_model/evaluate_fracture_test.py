import os
import csv
import time

import torch
import torch.nn as nn

from torch.utils.data import DataLoader
from torchvision import datasets, transforms
from torchvision.models import resnet18

from PIL import ImageFile

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    classification_report
)


# ============================================================
# ALLOW TRUNCATED IMAGES
# ============================================================

ImageFile.LOAD_TRUNCATED_IMAGES = True


# ============================================================
# CONFIGURATION
# ============================================================

TEST_DIR = (
    r"fracture_dataset\archive (1)\Bone_Fracture_Binary_Classification"
    r"\Bone_Fracture_Binary_Classification\test"
)

MODEL_PATH = r"models\fracture_resnet18.pth"

RESULTS_DIR = "results"

CSV_PATH = os.path.join(
    RESULTS_DIR,
    "fracture_test_predictions.csv"
)

IMAGE_SIZE = 224

BATCH_SIZE = 32

NUM_WORKERS = 0


# ============================================================
# DEVICE
# ============================================================

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)


# ============================================================
# HEADER
# ============================================================

print()
print("=" * 75)
print("             FRACTURE MODEL TEST EVALUATION")
print("=" * 75)

print()
print("Device:", DEVICE)

if torch.cuda.is_available():

    print(
        "GPU:",
        torch.cuda.get_device_name(0)
    )

else:

    print(
        "GPU: Not available - using CPU"
    )


# ============================================================
# CHECK FILES
# ============================================================

print()
print("=" * 75)
print("CHECKING FILES")
print("=" * 75)


if not os.path.exists(TEST_DIR):

    raise FileNotFoundError(
        f"\nTest directory not found:\n{TEST_DIR}"
    )


if not os.path.exists(MODEL_PATH):

    raise FileNotFoundError(
        f"\nModel file not found:\n{MODEL_PATH}"
    )


os.makedirs(
    RESULTS_DIR,
    exist_ok=True
)


print()
print("Test directory:")
print(TEST_DIR)

print()
print("Model:")
print(MODEL_PATH)


# ============================================================
# TRANSFORM
# ============================================================

test_transform = transforms.Compose([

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
# LOAD TEST DATASET
# ============================================================

print()
print("=" * 75)
print("LOADING TEST DATASET")
print("=" * 75)


test_dataset = datasets.ImageFolder(
    TEST_DIR,
    transform=test_transform
)


print()
print("Classes:")
print(test_dataset.classes)


print()
print("Class mapping:")
print(test_dataset.class_to_idx)


print()
print(
    "Total test images:",
    len(test_dataset)
)


# ============================================================
# CLASS DISTRIBUTION
# ============================================================

print()
print("=" * 75)
print("TEST CLASS DISTRIBUTION")
print("=" * 75)


for class_index, class_name in enumerate(
    test_dataset.classes
):

    count = sum(
        1
        for label in test_dataset.targets
        if label == class_index
    )

    print(
        f"{class_name:20s}: {count}"
    )


# ============================================================
# TEST DATALOADER
# ============================================================

print()
print("Creating test DataLoader...")


test_loader = DataLoader(
    test_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=NUM_WORKERS
)


total_batches = len(test_loader)


print(
    f"Test batches: {total_batches}"
)


# ============================================================
# CREATE MODEL
# ============================================================

print()
print("=" * 75)
print("LOADING RESNET18 MODEL")
print("=" * 75)


model = resnet18(
    weights=None
)


# Same final layer used during training

model.fc = nn.Linear(
    model.fc.in_features,
    1
)


# ============================================================
# LOAD WEIGHTS
# ============================================================

print()
print("Loading trained weights...")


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
print("✓ Model loaded successfully.")


# ============================================================
# LOSS
# ============================================================

criterion = nn.BCEWithLogitsLoss()


# ============================================================
# EVALUATION
# ============================================================

print()
print("=" * 75)
print("RUNNING TEST EVALUATION")
print("=" * 75)

print()

start_time = time.time()


all_original_labels = []

all_fracture_labels = []

all_predictions = []

all_fracture_probabilities = []

all_paths = []


total_images = len(test_dataset)

processed_images = 0


with torch.no_grad():

    for batch_number, (images, labels) in enumerate(
        test_loader,
        start=1
    ):

        # ----------------------------------------------------
        # MOVE TO DEVICE
        # ----------------------------------------------------

        images = images.to(
            DEVICE
        )

        labels = labels.to(
            DEVICE
        )


        # ----------------------------------------------------
        # MODEL
        # ----------------------------------------------------

        logits = model(
            images
        ).squeeze(1)


        # sigmoid output = probability of class 1
        # class 1 = NOT FRACTURED

        probability_not_fractured = torch.sigmoid(
            logits
        )


        # Therefore:
        # probability of FRACTURED = 1 - probability_not_fractured

        probability_fractured = (
            1.0 -
            probability_not_fractured
        )


        # ----------------------------------------------------
        # CONVERT LABELS
        # ----------------------------------------------------

        # Original mapping:
        #
        # fractured     = 0
        # not fractured = 1
        #
        # For evaluation:
        #
        # fractured     = 1
        # not fractured = 0

        fracture_labels = (
            labels == 0
        ).long()


        # ----------------------------------------------------
        # PREDICTION
        # ----------------------------------------------------

        predictions = (
            probability_fractured >= 0.5
        ).long()


        # ----------------------------------------------------
        # STORE
        # ----------------------------------------------------

        all_original_labels.extend(
            labels.cpu().numpy().tolist()
        )


        all_fracture_labels.extend(
            fracture_labels.cpu().numpy().tolist()
        )


        all_predictions.extend(
            predictions.cpu().numpy().tolist()
        )


        all_fracture_probabilities.extend(
            probability_fractured.cpu().numpy().tolist()
        )


        # ----------------------------------------------------
        # FILE PATHS
        # ----------------------------------------------------

        start_index = (
            processed_images
        )

        end_index = (
            processed_images
            +
            len(labels)
        )


        batch_paths = [
            test_dataset.samples[i][0]
            for i in range(
                start_index,
                end_index
            )
        ]


        all_paths.extend(
            batch_paths
        )


        processed_images += len(labels)


        # ----------------------------------------------------
        # PROGRESS
        # ----------------------------------------------------

        percentage = (
            processed_images
            /
            total_images
            *
            100
        )


        print(
            f"\rProgress: "
            f"{percentage:6.2f}% "
            f"({processed_images}/{total_images})",
            end="",
            flush=True
        )


print()


elapsed_time = (
    time.time()
    -
    start_time
)


# ============================================================
# METRICS
# ============================================================

print()
print("=" * 75)
print("CALCULATING TEST METRICS")
print("=" * 75)


accuracy = accuracy_score(
    all_fracture_labels,
    all_predictions
)


precision = precision_score(
    all_fracture_labels,
    all_predictions,
    zero_division=0
)


recall = recall_score(
    all_fracture_labels,
    all_predictions,
    zero_division=0
)


f1 = f1_score(
    all_fracture_labels,
    all_predictions,
    zero_division=0
)


try:

    auc = roc_auc_score(
        all_fracture_labels,
        all_fracture_probabilities
    )

except ValueError:

    auc = 0.0


# ============================================================
# CONFUSION MATRIX
# ============================================================

cm = confusion_matrix(
    all_fracture_labels,
    all_predictions
)


# ============================================================
# PRINT RESULTS
# ============================================================

print()

print(
    f"Test Images : {total_images}"
)

print()

print(
    f"Accuracy    : {accuracy:.4f}"
)

print(
    f"Accuracy    : {accuracy * 100:.2f}%"
)

print()

print(
    f"Precision   : {precision:.4f}"
)

print(
    f"Recall      : {recall:.4f}"
)

print(
    f"F1 Score    : {f1:.4f}"
)

print(
    f"ROC-AUC     : {auc:.4f}"
)

print()

print(
    f"Evaluation Time : "
    f"{elapsed_time / 60:.2f} minutes"
)


# ============================================================
# CONFUSION MATRIX
# ============================================================

print()
print("=" * 75)
print("CONFUSION MATRIX")
print("=" * 75)

print()

print(
    "                         PREDICTED"
)

print(
    "                    Not Fractured  Fractured"
)

print(
    f"ACTUAL NOT              "
    f"{cm[0][0]:8d}    "
    f"{cm[0][1]:8d}"
)

print(
    f"ACTUAL FRACTURED        "
    f"{cm[1][0]:8d}    "
    f"{cm[1][1]:8d}"
)


# ============================================================
# CLASSIFICATION REPORT
# ============================================================

print()
print("=" * 75)
print("CLASSIFICATION REPORT")
print("=" * 75)

print()

print(
    classification_report(
        all_fracture_labels,
        all_predictions,
        target_names=[
            "Not Fractured",
            "Fractured"
        ],
        zero_division=0
    )
)


# ============================================================
# SAVE CSV
# ============================================================

print()
print("=" * 75)
print("SAVING TEST PREDICTIONS")
print("=" * 75)


with open(
    CSV_PATH,
    "w",
    newline="",
    encoding="utf-8"
) as csv_file:

    writer = csv.writer(
        csv_file
    )


    # Header

    writer.writerow([
        "image_path",
        "actual",
        "prediction",
        "fracture_probability",
        "confidence"
    ])


    # Rows

    for i in range(
        len(all_paths)
    ):

        actual = (
            "FRACTURED"
            if all_fracture_labels[i] == 1
            else
            "NOT FRACTURED"
        )


        prediction = (
            "FRACTURED"
            if all_predictions[i] == 1
            else
            "NOT FRACTURED"
        )


        probability = (
            all_fracture_probabilities[i]
        )


        confidence = (
            probability
            if prediction == "FRACTURED"
            else
            1.0 - probability
        )


        writer.writerow([
            all_paths[i],
            actual,
            prediction,
            f"{probability:.6f}",
            f"{confidence:.6f}"
        ])


print()

print(
    "✓ Predictions saved:"
)

print(
    CSV_PATH
)


# ============================================================
# FINAL SUMMARY
# ============================================================

print()
print("=" * 75)
print("             TEST EVALUATION COMPLETE")
print("=" * 75)

print()

print(
    f"Test Images       : {total_images}"
)

print(
    f"Accuracy          : {accuracy * 100:.2f}%"
)

print(
    f"Precision         : {precision * 100:.2f}%"
)

print(
    f"Recall            : {recall * 100:.2f}%"
)

print(
    f"F1 Score          : {f1 * 100:.2f}%"
)

print(
    f"ROC-AUC           : {auc * 100:.2f}%"
)

print()

print(
    "Test set was NOT used during training."
)

print(
    "Test set was NOT used for threshold tuning."
)

print()

print(
    "Results file:"
)

print(
    CSV_PATH
)

print()

print("=" * 75)