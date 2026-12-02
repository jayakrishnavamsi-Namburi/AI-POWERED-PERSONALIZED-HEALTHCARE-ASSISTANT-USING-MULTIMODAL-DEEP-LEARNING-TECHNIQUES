import os
import csv
import json
import numpy as np
import torch
import torch.nn as nn

from PIL import Image, ImageFile
from torchvision import models, transforms
from torch.utils.data import Dataset, DataLoader

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    classification_report
)

# =========================================================
# SETTINGS
# =========================================================

TEST_CSV = r"fracatlas\prepared\test.csv"

MODEL_PATH = r"models\fracture_fracatlas_resnet18.pth"

RESULTS_DIR = r"results"

# IMPORTANT:
# This threshold was selected ONLY from validation.
FROZEN_THRESHOLD = 0.55

IMAGE_SIZE = 224
BATCH_SIZE = 32

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

ImageFile.LOAD_TRUNCATED_IMAGES = True

os.makedirs(
    RESULTS_DIR,
    exist_ok=True
)


# =========================================================
# DATASET
# =========================================================

class FracAtlasTestDataset(Dataset):

    def __init__(self, csv_path, transform=None):

        self.transform = transform
        self.samples = []

        with open(
            csv_path,
            "r",
            encoding="utf-8-sig"
        ) as f:

            reader = csv.DictReader(f)

            for row in reader:

                image_path = row["image_path"]

                image_path = image_path.replace(
                    "/",
                    os.sep
                )

                # FracAtlas uses "fractured"
                # as the binary target.
                label = int(
                    row["fractured"]
                )

                self.samples.append({
                    "image_path": image_path,
                    "label": label
                })

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, index):

        item = self.samples[index]

        image_path = item["image_path"]
        label = item["label"]

        try:

            image = Image.open(
                image_path
            ).convert("RGB")

        except Exception as e:

            print(
                f"WARNING: Could not read image:"
            )

            print(image_path)
            print(e)

            image = Image.new(
                "RGB",
                (IMAGE_SIZE, IMAGE_SIZE),
                0
            )

        if self.transform:

            image = self.transform(image)

        return image, label, image_path


# =========================================================
# MODEL
# =========================================================

def create_model():

    model = models.resnet18(
        weights=None
    )

    model.fc = nn.Linear(
        model.fc.in_features,
        1
    )

    return model


# =========================================================
# START
# =========================================================

print("=" * 70)
print("FRACATLAS MODEL 2-v2")
print("FINAL TEST EVALUATION")
print("=" * 70)

print()

print(f"Device          : {DEVICE}")
print(f"Model           : {MODEL_PATH}")
print(f"Test CSV        : {TEST_CSV}")
print(f"Frozen threshold: {FROZEN_THRESHOLD:.2f}")

print()


# =========================================================
# LOAD MODEL
# =========================================================

checkpoint = torch.load(
    MODEL_PATH,
    map_location=DEVICE,
    weights_only=False
)

model = create_model()

model.load_state_dict(
    checkpoint["model_state_dict"]
)

model.to(DEVICE)

model.eval()

print("Model loaded successfully.")

print()


# =========================================================
# TRANSFORM
# =========================================================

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


# =========================================================
# TEST DATA
# =========================================================

dataset = FracAtlasTestDataset(
    TEST_CSV,
    transform=transform
)

loader = DataLoader(
    dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=0
)

print(
    f"Test images: {len(dataset)}"
)

print()

print(
    "Running predictions on untouched test set..."
)

print()


# =========================================================
# PREDICTIONS
# =========================================================

all_labels = []
all_probabilities = []
all_paths = []

with torch.no_grad():

    for batch_images, batch_labels, batch_paths in loader:

        batch_images = batch_images.to(
            DEVICE
        )

        outputs = model(
            batch_images
        )

        probabilities = torch.sigmoid(
            outputs
        ).squeeze(1)

        all_labels.extend(
            batch_labels.numpy().tolist()
        )

        all_probabilities.extend(
            probabilities.cpu().numpy().tolist()
        )

        all_paths.extend(
            batch_paths
        )


y_true = np.array(
    all_labels
)

y_prob = np.array(
    all_probabilities
)


# =========================================================
# APPLY FROZEN THRESHOLD
# =========================================================

y_pred = (
    y_prob >= FROZEN_THRESHOLD
).astype(int)


# =========================================================
# DATASET INFORMATION
# =========================================================

total = len(y_true)

fractured_count = int(
    np.sum(y_true == 1)
)

not_fractured_count = int(
    np.sum(y_true == 0)
)


print("=" * 70)
print("TEST DATASET INFORMATION")
print("=" * 70)

print()

print(
    f"Total images       : {total}"
)

print(
    f"Fractured          : {fractured_count}"
)

print(
    f"Not fractured      : {not_fractured_count}"
)

print()


# =========================================================
# METRICS
# =========================================================

accuracy = accuracy_score(
    y_true,
    y_pred
)

precision = precision_score(
    y_true,
    y_pred,
    zero_division=0
)

recall = recall_score(
    y_true,
    y_pred,
    zero_division=0
)

f1 = f1_score(
    y_true,
    y_pred,
    zero_division=0
)

roc_auc = roc_auc_score(
    y_true,
    y_prob
)

pr_auc = average_precision_score(
    y_true,
    y_prob
)


# =========================================================
# CONFUSION MATRIX
# =========================================================

cm = confusion_matrix(
    y_true,
    y_pred,
    labels=[0, 1]
)

tn, fp, fn, tp = cm.ravel()


# =========================================================
# PRINT FINAL RESULTS
# =========================================================

print("=" * 70)
print("FINAL UNBIASED TEST RESULTS")
print("=" * 70)

print()

print(
    f"Frozen threshold : {FROZEN_THRESHOLD:.2f}"
)

print(
    f"Accuracy         : {accuracy * 100:.2f}%"
)

print(
    f"Precision        : {precision * 100:.2f}%"
)

print(
    f"Recall           : {recall * 100:.2f}%"
)

print(
    f"F1 Score         : {f1 * 100:.2f}%"
)

print(
    f"ROC-AUC          : {roc_auc:.4f}"
)

print(
    f"PR-AUC            : {pr_auc:.4f}"
)

print()


# =========================================================
# CONFUSION MATRIX
# =========================================================

print("=" * 70)
print("CONFUSION MATRIX")
print("=" * 70)

print()

print(
    "                 Predicted"
)

print(
    "              NOT      FRACTURED"
)

print(
    f"Actual NOT     {tn:4d}       {fp:4d}"
)

print(
    f"Actual FRACT.  {fn:4d}       {tp:4d}"
)

print()

print(
    f"True Negatives : {tn}"
)

print(
    f"False Positives: {fp}"
)

print(
    f"False Negatives: {fn}"
)

print(
    f"True Positives : {tp}"
)

print()


# =========================================================
# CLASSIFICATION REPORT
# =========================================================

print("=" * 70)
print("CLASSIFICATION REPORT")
print("=" * 70)

print()

print(
    classification_report(
        y_true,
        y_pred,

        target_names=[
            "Not Fractured",
            "Fractured"
        ],

        digits=4,

        zero_division=0
    )
)


# =========================================================
# SAVE TEST PREDICTIONS
# =========================================================

prediction_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_final_test_predictions_threshold_055.csv"
)

with open(
    prediction_csv,
    "w",
    newline="",
    encoding="utf-8"
) as f:

    writer = csv.writer(f)

    writer.writerow([
        "image_path",
        "actual_label",
        "fracture_probability",
        "not_fracture_probability",
        "prediction",
        "correct",
        "confidence"
    ])

    for path, actual, probability, prediction in zip(
        all_paths,
        y_true,
        y_prob,
        y_pred
    ):

        not_probability = (
            1.0 - probability
        )

        confidence = max(
            probability,
            not_probability
        )

        correct = (
            int(actual) ==
            int(prediction)
        )

        writer.writerow([
            path,
            int(actual),
            probability,
            not_probability,
            int(prediction),
            correct,
            confidence
        ])


# =========================================================
# FALSE POSITIVES
# =========================================================

false_positive_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_final_false_positives_threshold_055.csv"
)

false_positive_indices = np.where(
    (y_true == 0) &
    (y_pred == 1)
)[0]


with open(
    false_positive_csv,
    "w",
    newline="",
    encoding="utf-8"
) as f:

    writer = csv.writer(f)

    writer.writerow([
        "image_path",
        "actual",
        "fracture_probability",
        "prediction",
        "confidence"
    ])

    for index in false_positive_indices:

        confidence = max(
            y_prob[index],
            1.0 - y_prob[index]
        )

        writer.writerow([
            all_paths[index],
            "NOT FRACTURED",
            y_prob[index],
            "FRACTURED",
            confidence
        ])


# =========================================================
# FALSE NEGATIVES
# =========================================================

false_negative_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_final_false_negatives_threshold_055.csv"
)

false_negative_indices = np.where(
    (y_true == 1) &
    (y_pred == 0)
)[0]


with open(
    false_negative_csv,
    "w",
    newline="",
    encoding="utf-8"
) as f:

    writer = csv.writer(f)

    writer.writerow([
        "image_path",
        "actual",
        "fracture_probability",
        "prediction",
        "confidence"
    ])

    for index in false_negative_indices:

        confidence = max(
            y_prob[index],
            1.0 - y_prob[index]
        )

        writer.writerow([
            all_paths[index],
            "FRACTURED",
            y_prob[index],
            "NOT FRACTURED",
            confidence
        ])


# =========================================================
# MOST UNCERTAIN
# =========================================================

uncertainty_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_final_uncertain_threshold_055.csv"
)

distance_from_threshold = np.abs(
    y_prob - FROZEN_THRESHOLD
)

uncertain_indices = np.argsort(
    distance_from_threshold
)[:30]


with open(
    uncertainty_csv,
    "w",
    newline="",
    encoding="utf-8"
) as f:

    writer = csv.writer(f)

    writer.writerow([
        "image_path",
        "actual_label",
        "fracture_probability",
        "distance_from_threshold"
    ])

    for index in uncertain_indices:

        writer.writerow([
            all_paths[index],
            int(y_true[index]),
            y_prob[index],
            distance_from_threshold[index]
        ])


# =========================================================
# SAVE SUMMARY
# =========================================================

summary = {

    "model":
        "FracAtlas ResNet18 Model 2-v2",

    "model_path":
        MODEL_PATH,

    "test_csv":
        TEST_CSV,

    "threshold":
        FROZEN_THRESHOLD,

    "threshold_source":
        "validation_set",

    "test_set_used_for_threshold_selection":
        False,

    "total_images":
        int(total),

    "fractured_images":
        int(fractured_count),

    "not_fractured_images":
        int(not_fractured_count),

    "accuracy":
        float(accuracy),

    "precision":
        float(precision),

    "recall":
        float(recall),

    "f1":
        float(f1),

    "roc_auc":
        float(roc_auc),

    "pr_auc":
        float(pr_auc),

    "true_negatives":
        int(tn),

    "false_positives":
        int(fp),

    "false_negatives":
        int(fn),

    "true_positives":
        int(tp)
}


summary_json = os.path.join(
    RESULTS_DIR,
    "fracatlas_final_test_summary_threshold_055.json"
)

with open(
    summary_json,
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        summary,
        f,
        indent=4
    )


# =========================================================
# FINAL FILE LIST
# =========================================================

print("=" * 70)
print("FILES CREATED")
print("=" * 70)

print()

print(
    f"1. {prediction_csv}"
)

print(
    f"2. {false_positive_csv}"
)

print(
    f"3. {false_negative_csv}"
)

print(
    f"4. {uncertainty_csv}"
)

print(
    f"5. {summary_json}"
)

print()

print("=" * 70)
print("MODEL 2-v2 FINAL TEST EVALUATION COMPLETE")
print("=" * 70)

print()

print(
    "Threshold 0.55 was selected from validation only."
)

print(
    "The 615-image test set was used only for final evaluation."
)

print("=" * 70)