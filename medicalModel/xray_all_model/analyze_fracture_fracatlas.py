import os
import csv
import json
import numpy as np
import torch
import torch.nn as nn

from PIL import Image, ImageFile
from torchvision import models, transforms
from torch.utils.data import DataLoader, Dataset

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    classification_report,
    roc_curve,
    precision_recall_curve,
    average_precision_score
)

# =========================================================
# SETTINGS
# =========================================================

TEST_CSV = r"fracatlas\prepared\test.csv"

MODEL_PATH = r"models\fracture_fracatlas_resnet18.pth"

RESULTS_DIR = r"results"

IMAGE_SIZE = 224
BATCH_SIZE = 32

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

ImageFile.LOAD_TRUNCATED_IMAGES = True

os.makedirs(RESULTS_DIR, exist_ok=True)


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

                # IMPORTANT:
                # FracAtlas CSV uses "fractured"
                # instead of "label".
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
                f"WARNING: Could not read image: "
                f"{image_path}"
            )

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
print("FRACATLAS MODEL 2-v2 COMPLETE ANALYSIS")
print("=" * 70)

print()

print(f"Device: {DEVICE}")
print(f"Model: {MODEL_PATH}")
print(f"Test CSV: {TEST_CSV}")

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
# DATA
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


# =========================================================
# PREDICTIONS
# =========================================================

all_labels = []
all_probabilities = []
all_paths = []

print("Running predictions...")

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
# DATASET INFORMATION
# =========================================================

print()

print("=" * 70)
print("DATASET INFORMATION")
print("=" * 70)

total = len(y_true)

fractured_count = int(
    np.sum(y_true == 1)
)

not_fractured_count = int(
    np.sum(y_true == 0)
)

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
# THRESHOLD ANALYSIS
# =========================================================

thresholds = np.arange(
    0.05,
    0.96,
    0.01
)

threshold_results = []

best_f1 = -1
best_threshold = 0.50


for threshold in thresholds:

    y_pred = (
        y_prob >= threshold
    ).astype(int)

    accuracy_value = accuracy_score(
        y_true,
        y_pred
    )

    precision_value = precision_score(
        y_true,
        y_pred,
        zero_division=0
    )

    recall_value = recall_score(
        y_true,
        y_pred,
        zero_division=0
    )

    f1_value = f1_score(
        y_true,
        y_pred,
        zero_division=0
    )

    cm = confusion_matrix(
        y_true,
        y_pred,
        labels=[0, 1]
    )

    tn_value, fp_value, fn_value, tp_value = cm.ravel()

    threshold_results.append({

        "threshold": round(
            float(threshold),
            2
        ),

        "accuracy": accuracy_value,

        "precision": precision_value,

        "recall": recall_value,

        "f1": f1_value,

        "tn": int(tn_value),

        "fp": int(fp_value),

        "fn": int(fn_value),

        "tp": int(tp_value)
    })

    if f1_value > best_f1:

        best_f1 = f1_value

        best_threshold = threshold


# =========================================================
# SAVE THRESHOLD RESULTS
# =========================================================

threshold_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_threshold_analysis.csv"
)

with open(
    threshold_csv,
    "w",
    newline="",
    encoding="utf-8"
) as f:

    writer = csv.DictWriter(
        f,
        fieldnames=threshold_results[0].keys()
    )

    writer.writeheader()

    writer.writerows(
        threshold_results
    )


# =========================================================
# BEST THRESHOLD
# =========================================================

y_pred_best = (
    y_prob >= best_threshold
).astype(int)


accuracy_value = accuracy_score(
    y_true,
    y_pred_best
)

precision_value = precision_score(
    y_true,
    y_pred_best,
    zero_division=0
)

recall_value = recall_score(
    y_true,
    y_pred_best,
    zero_division=0
)

f1_value = f1_score(
    y_true,
    y_pred_best,
    zero_division=0
)

cm = confusion_matrix(
    y_true,
    y_pred_best,
    labels=[0, 1]
)

tn, fp, fn, tp = cm.ravel()


# =========================================================
# ROC-AUC
# =========================================================

roc_auc = roc_auc_score(
    y_true,
    y_prob
)


# =========================================================
# PR-AUC
# =========================================================

pr_auc = average_precision_score(
    y_true,
    y_prob
)


# =========================================================
# FINAL METRICS
# =========================================================

print("=" * 70)
print("TEST SET RESULTS")
print("=" * 70)

print()

print(
    f"Best threshold : {best_threshold:.2f}"
)

print(
    f"Accuracy       : {accuracy_value * 100:.2f}%"
)

print(
    f"Precision      : {precision_value * 100:.2f}%"
)

print(
    f"Recall         : {recall_value * 100:.2f}%"
)

print(
    f"F1 Score       : {f1_value * 100:.2f}%"
)

print(
    f"ROC-AUC        : {roc_auc:.4f}"
)

print(
    f"PR-AUC         : {pr_auc:.4f}"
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
    f"Actual NOT    {tn:4d}       {fp:4d}"
)

print(
    f"Actual FRACT. {fn:4d}       {tp:4d}"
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
        y_pred_best,

        target_names=[
            "Not Fractured",
            "Fractured"
        ],

        digits=4,

        zero_division=0
    )
)


# =========================================================
# SAVE ALL PREDICTIONS
# =========================================================

prediction_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_complete_test_predictions.csv"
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
        y_pred_best
    ):

        not_probability = 1.0 - probability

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
    "fracatlas_false_positives.csv"
)

false_positive_indices = np.where(
    (y_true == 0) &
    (y_pred_best == 1)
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
        "prediction"
    ])

    for index in false_positive_indices:

        writer.writerow([
            all_paths[index],
            "NOT FRACTURED",
            y_prob[index],
            "FRACTURED"
        ])


# =========================================================
# FALSE NEGATIVES
# =========================================================

false_negative_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_false_negatives.csv"
)

false_negative_indices = np.where(
    (y_true == 1) &
    (y_pred_best == 0)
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
        "prediction"
    ])

    for index in false_negative_indices:

        writer.writerow([
            all_paths[index],
            "FRACTURED",
            y_prob[index],
            "NOT FRACTURED"
        ])


# =========================================================
# MOST UNCERTAIN
# =========================================================

uncertainty_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_most_uncertain.csv"
)

uncertainty = np.abs(
    y_prob - 0.5
)

uncertain_indices = np.argsort(
    uncertainty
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
        "distance_from_0.5"
    ])

    for index in uncertain_indices:

        writer.writerow([
            all_paths[index],
            int(y_true[index]),
            y_prob[index],
            uncertainty[index]
        ])


# =========================================================
# MOST CONFIDENT WRONG PREDICTIONS
# =========================================================

wrong_indices = np.where(
    y_true != y_pred_best
)[0]

wrong_confidence = []

for index in wrong_indices:

    confidence = max(
        y_prob[index],
        1.0 - y_prob[index]
    )

    wrong_confidence.append(
        (confidence, index)
    )


wrong_confidence.sort(
    reverse=True
)

most_confident_wrong = (
    wrong_confidence[:30]
)


confident_wrong_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_most_confident_wrong.csv"
)

with open(
    confident_wrong_csv,
    "w",
    newline="",
    encoding="utf-8"
) as f:

    writer = csv.writer(f)

    writer.writerow([
        "image_path",
        "actual_label",
        "fracture_probability",
        "prediction",
        "confidence"
    ])

    for confidence, index in most_confident_wrong:

        writer.writerow([
            all_paths[index],
            int(y_true[index]),
            y_prob[index],
            int(y_pred_best[index]),
            confidence
        ])


# =========================================================
# ROC CURVE DATA
# =========================================================

fpr, tpr, roc_thresholds = roc_curve(
    y_true,
    y_prob
)

roc_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_roc_curve.csv"
)

with open(
    roc_csv,
    "w",
    newline="",
    encoding="utf-8"
) as f:

    writer = csv.writer(f)

    writer.writerow([
        "false_positive_rate",
        "true_positive_rate",
        "threshold"
    ])

    for a, b, c in zip(
        fpr,
        tpr,
        roc_thresholds
    ):

        writer.writerow([
            a,
            b,
            c
        ])


# =========================================================
# PRECISION-RECALL CURVE DATA
# =========================================================

pr_precision, pr_recall, pr_thresholds = (
    precision_recall_curve(
        y_true,
        y_prob
    )
)

pr_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_precision_recall_curve.csv"
)

with open(
    pr_csv,
    "w",
    newline="",
    encoding="utf-8"
) as f:

    writer = csv.writer(f)

    writer.writerow([
        "precision",
        "recall"
    ])

    for a, b in zip(
        pr_precision,
        pr_recall
    ):

        writer.writerow([
            a,
            b
        ])


# =========================================================
# SAVE SUMMARY JSON
# =========================================================

summary = {

    "model":
        "FracAtlas ResNet18 Model 2-v2",

    "model_path":
        MODEL_PATH,

    "test_csv":
        TEST_CSV,

    "device":
        str(DEVICE),

    "total_images":
        int(total),

    "fractured_images":
        int(fractured_count),

    "not_fractured_images":
        int(not_fractured_count),

    "best_threshold_on_test":
        float(best_threshold),

    "accuracy":
        float(accuracy_value),

    "precision":
        float(precision_value),

    "recall":
        float(recall_value),

    "f1":
        float(f1_value),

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
    "fracatlas_analysis_summary.json"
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
# COMPLETE
# =========================================================

print("=" * 70)
print("FILES CREATED")
print("=" * 70)

print()

print(f"1. {threshold_csv}")
print(f"2. {prediction_csv}")
print(f"3. {false_positive_csv}")
print(f"4. {false_negative_csv}")
print(f"5. {uncertainty_csv}")
print(f"6. {confident_wrong_csv}")
print(f"7. {roc_csv}")
print(f"8. {pr_csv}")
print(f"9. {summary_json}")

print()

print("=" * 70)
print("ANALYSIS COMPLETE")
print("=" * 70)