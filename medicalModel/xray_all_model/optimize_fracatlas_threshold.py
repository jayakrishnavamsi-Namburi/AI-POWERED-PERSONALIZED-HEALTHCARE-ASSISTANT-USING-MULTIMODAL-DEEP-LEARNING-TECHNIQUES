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
    confusion_matrix
)

# =========================================================
# SETTINGS
# =========================================================

VAL_CSV = r"fracatlas\prepared\val.csv"

MODEL_PATH = r"models\fracture_fracatlas_resnet18.pth"

RESULTS_DIR = r"results"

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

class FracAtlasValidationDataset(Dataset):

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
                # FracAtlas uses "fractured"
                # as the binary target column.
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
print("VALIDATION THRESHOLD OPTIMIZATION")
print("=" * 70)

print()

print(f"Device    : {DEVICE}")
print(f"Model     : {MODEL_PATH}")
print(f"Validation: {VAL_CSV}")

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
# LOAD VALIDATION DATA
# =========================================================

dataset = FracAtlasValidationDataset(
    VAL_CSV,
    transform=transform
)

loader = DataLoader(
    dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=0
)

print(
    f"Validation images: {len(dataset)}"
)

print()


# =========================================================
# GET PREDICTIONS
# =========================================================

all_labels = []
all_probabilities = []
all_paths = []

print("Running validation predictions...")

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
print("VALIDATION DATASET")
print("=" * 70)

fractured_count = int(
    np.sum(y_true == 1)
)

not_fractured_count = int(
    np.sum(y_true == 0)
)

print(
    f"Total images       : {len(y_true)}"
)

print(
    f"Fractured          : {fractured_count}"
)

print(
    f"Not fractured      : {not_fractured_count}"
)

print()


# =========================================================
# THRESHOLD SEARCH
# =========================================================

thresholds = np.arange(
    0.05,
    0.96,
    0.01
)

results = []

best_f1 = -1.0
best_threshold = 0.50


for threshold in thresholds:

    y_pred = (
        y_prob >= threshold
    ).astype(int)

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

    cm = confusion_matrix(
        y_true,
        y_pred,
        labels=[0, 1]
    )

    tn, fp, fn, tp = cm.ravel()

    results.append({

        "threshold": round(
            float(threshold),
            2
        ),

        "accuracy": accuracy,

        "precision": precision,

        "recall": recall,

        "f1": f1,

        "tn": int(tn),

        "fp": int(fp),

        "fn": int(fn),

        "tp": int(tp)
    })

    # -----------------------------------------------------
    # Select best threshold based on F1
    # -----------------------------------------------------

    if f1 > best_f1:

        best_f1 = f1

        best_threshold = threshold


# =========================================================
# BEST THRESHOLD METRICS
# =========================================================

best_predictions = (
    y_prob >= best_threshold
).astype(int)


best_accuracy = accuracy_score(
    y_true,
    best_predictions
)

best_precision = precision_score(
    y_true,
    best_predictions,
    zero_division=0
)

best_recall = recall_score(
    y_true,
    best_predictions,
    zero_division=0
)

best_f1_value = f1_score(
    y_true,
    best_predictions,
    zero_division=0
)

best_cm = confusion_matrix(
    y_true,
    best_predictions,
    labels=[0, 1]
)

tn, fp, fn, tp = best_cm.ravel()


# =========================================================
# PRINT RESULTS
# =========================================================

print("=" * 70)
print("BEST VALIDATION THRESHOLD")
print("=" * 70)

print()

print(
    f"Threshold : {best_threshold:.2f}"
)

print(
    f"Accuracy  : {best_accuracy * 100:.2f}%"
)

print(
    f"Precision : {best_precision * 100:.2f}%"
)

print(
    f"Recall    : {best_recall * 100:.2f}%"
)

print(
    f"F1 Score  : {best_f1_value * 100:.2f}%"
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
# SAVE ALL THRESHOLD RESULTS
# =========================================================

threshold_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_validation_threshold_results.csv"
)

with open(
    threshold_csv,
    "w",
    newline="",
    encoding="utf-8"
) as f:

    writer = csv.DictWriter(
        f,
        fieldnames=results[0].keys()
    )

    writer.writeheader()

    writer.writerows(
        results
    )


# =========================================================
# SAVE BEST THRESHOLD JSON
# =========================================================

threshold_json = os.path.join(
    RESULTS_DIR,
    "best_fracatlas_threshold.json"
)

threshold_info = {

    "model":
        "FracAtlas ResNet18 Model 2-v2",

    "threshold_selection":
        "validation_set",

    "validation_csv":
        VAL_CSV,

    "best_threshold":
        float(best_threshold),

    "validation_accuracy":
        float(best_accuracy),

    "validation_precision":
        float(best_precision),

    "validation_recall":
        float(best_recall),

    "validation_f1":
        float(best_f1_value),

    "true_negatives":
        int(tn),

    "false_positives":
        int(fp),

    "false_negatives":
        int(fn),

    "true_positives":
        int(tp)
}


with open(
    threshold_json,
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        threshold_info,
        f,
        indent=4
    )


# =========================================================
# SAVE VALIDATION PREDICTIONS
# =========================================================

prediction_csv = os.path.join(
    RESULTS_DIR,
    "fracatlas_validation_predictions.csv"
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
        "correct"
    ])

    for path, actual, probability, prediction in zip(
        all_paths,
        y_true,
        y_prob,
        best_predictions
    ):

        not_probability = (
            1.0 - probability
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
            correct
        ])


# =========================================================
# PRINT THRESHOLD COMPARISON
# =========================================================

print("=" * 70)
print("IMPORTANT THRESHOLD COMPARISON")
print("=" * 70)

print()

comparison_values = [
    0.10,
    0.20,
    0.30,
    0.40,
    0.50,
    0.60,
    0.70,
    0.80,
    0.90
]

print(
    f"{'Threshold':<12}"
    f"{'Accuracy':<12}"
    f"{'Precision':<12}"
    f"{'Recall':<12}"
    f"{'F1':<12}"
)

print("-" * 60)

for value in comparison_values:

    y_pred = (
        y_prob >= value
    ).astype(int)

    acc = accuracy_score(
        y_true,
        y_pred
    )

    prec = precision_score(
        y_true,
        y_pred,
        zero_division=0
    )

    rec = recall_score(
        y_true,
        y_pred,
        zero_division=0
    )

    f1_score_value = f1_score(
        y_true,
        y_pred,
        zero_division=0
    )

    print(
        f"{value:<12.2f}"
        f"{acc * 100:<12.2f}"
        f"{prec * 100:<12.2f}"
        f"{rec * 100:<12.2f}"
        f"{f1_score_value * 100:<12.2f}"
    )

print()


# =========================================================
# FINAL MESSAGE
# =========================================================

print("=" * 70)
print("THRESHOLD OPTIMIZATION COMPLETE")
print("=" * 70)

print()

print(
    f"FINAL VALIDATION THRESHOLD: "
    f"{best_threshold:.2f}"
)

print()

print(
    "This threshold was selected ONLY "
    "from the validation set."
)

print(
    "The test set was NOT used."
)

print()

print("Files created:")

print(
    f"1. {threshold_csv}"
)

print(
    f"2. {threshold_json}"
)

print(
    f"3. {prediction_csv}"
)

print()

print(
    "Next step: evaluate this frozen "
    "threshold on the untouched test set."
)

print("=" * 70)