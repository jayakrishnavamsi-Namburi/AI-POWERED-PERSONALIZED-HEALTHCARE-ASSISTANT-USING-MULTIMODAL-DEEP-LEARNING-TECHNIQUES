import numpy as np
import pandas as pd
import torch
from torch.utils.data import DataLoader
from torchvision.models import resnet18

from dataset import XRayDataset, transform, BODY_PARTS, NUM_CLASSES


# ============================================================
# SETTINGS
# ============================================================

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

VAL_CSV = "dataset/val_split.csv"
MODEL_PATH = "models/body_part_resnet18.pth"

BATCH_SIZE = 16

THRESHOLDS = [
    0.20,
    0.25,
    0.30,
    0.35,
    0.40,
    0.45,
    0.50,
    0.55,
    0.60,
    0.65,
    0.70,
    0.75,
    0.80
]


# ============================================================
# LOAD DATASET
# ============================================================

print("=" * 70)
print("THRESHOLD OPTIMIZATION")
print("=" * 70)

print(f"Device: {DEVICE}")
print(f"Validation CSV: {VAL_CSV}")
print(f"Model: {MODEL_PATH}")

print("\nLoading validation dataset...")

val_dataset = XRayDataset(
    VAL_CSV,
    transform=transform
)

val_loader = DataLoader(
    val_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=0
)

print(f"Validation images: {len(val_dataset)}")


# ============================================================
# LOAD MODEL
# ============================================================

print("\nLoading trained model...")

model = resnet18(weights=None)

model.fc = torch.nn.Linear(
    model.fc.in_features,
    NUM_CLASSES
)

checkpoint = torch.load(
    MODEL_PATH,
    map_location=DEVICE
)

# Support both checkpoint formats
if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint:
    model.load_state_dict(checkpoint["model_state_dict"])
else:
    model.load_state_dict(checkpoint)

model = model.to(DEVICE)
model.eval()

print("Model loaded successfully.")


# ============================================================
# COLLECT PREDICTIONS
# ============================================================

print("\nRunning validation predictions...")

all_probabilities = []
all_labels = []

with torch.no_grad():

    for images, labels in val_loader:

        images = images.to(DEVICE)

        outputs = model(images)

        probabilities = torch.sigmoid(outputs)

        all_probabilities.append(
            probabilities.cpu().numpy()
        )

        all_labels.append(
            labels.numpy()
        )


probabilities = np.concatenate(all_probabilities)
labels = np.concatenate(all_labels)

print("Predictions collected.")


# ============================================================
# METRIC FUNCTIONS
# ============================================================

def calculate_metrics(y_true, y_pred):

    true_positive = (y_true * y_pred).sum(axis=0)

    false_positive = ((1 - y_true) * y_pred).sum(axis=0)

    false_negative = (y_true * (1 - y_pred)).sum(axis=0)

    precision = np.divide(
        true_positive,
        true_positive + false_positive,
        out=np.zeros_like(true_positive, dtype=float),
        where=(true_positive + false_positive) != 0
    )

    recall = np.divide(
        true_positive,
        true_positive + false_negative,
        out=np.zeros_like(true_positive, dtype=float),
        where=(true_positive + false_negative) != 0
    )

    f1 = np.divide(
        2 * precision * recall,
        precision + recall,
        out=np.zeros_like(precision, dtype=float),
        where=(precision + recall) != 0
    )

    macro_precision = precision.mean()
    macro_recall = recall.mean()
    macro_f1 = f1.mean()

    # Micro metrics
    tp = true_positive.sum()
    fp = false_positive.sum()
    fn = false_negative.sum()

    micro_precision = (
        tp / (tp + fp)
        if (tp + fp) > 0
        else 0
    )

    micro_recall = (
        tp / (tp + fn)
        if (tp + fn) > 0
        else 0
    )

    micro_f1 = (
        2 * micro_precision * micro_recall /
        (micro_precision + micro_recall)
        if (micro_precision + micro_recall) > 0
        else 0
    )

    return (
        macro_precision,
        macro_recall,
        macro_f1,
        micro_precision,
        micro_recall,
        micro_f1
    )


# ============================================================
# PRIMARY BODY-PART ACCURACY
# ============================================================

def calculate_primary_accuracy(y_true, probabilities):

    correct = 0

    for i in range(len(y_true)):

        true_classes = np.where(y_true[i] == 1)[0]

        predicted_class = np.argmax(probabilities[i])

        if predicted_class in true_classes:
            correct += 1

    return correct / len(y_true)


# ============================================================
# TEST THRESHOLDS
# ============================================================

print("\n" + "=" * 70)
print("TESTING THRESHOLDS")
print("=" * 70)

results = []

for threshold in THRESHOLDS:

    predictions = (
        probabilities >= threshold
    ).astype(np.float32)

    (
        macro_precision,
        macro_recall,
        macro_f1,
        micro_precision,
        micro_recall,
        micro_f1
    ) = calculate_metrics(
        labels,
        predictions
    )

    primary_accuracy = calculate_primary_accuracy(
        labels,
        probabilities
    )

    results.append({
        "Threshold": threshold,
        "Macro Precision": macro_precision,
        "Macro Recall": macro_recall,
        "Macro F1": macro_f1,
        "Micro Precision": micro_precision,
        "Micro Recall": micro_recall,
        "Micro F1": micro_f1,
        "Primary Accuracy": primary_accuracy
    })

    print(
        f"Threshold: {threshold:.2f} | "
        f"Macro F1: {macro_f1:.4f} | "
        f"Micro F1: {micro_f1:.4f} | "
        f"Primary Accuracy: {primary_accuracy:.4f}"
    )


# ============================================================
# RESULTS TABLE
# ============================================================

results_df = pd.DataFrame(results)

results_df.to_csv(
    "threshold_results.csv",
    index=False
)


# ============================================================
# BEST THRESHOLDS
# ============================================================

best_f1 = results_df.loc[
    results_df["Macro F1"].idxmax()
]

best_micro = results_df.loc[
    results_df["Micro F1"].idxmax()
]

best_accuracy = results_df.loc[
    results_df["Primary Accuracy"].idxmax()
]


print("\n" + "=" * 70)
print("BEST RESULTS")
print("=" * 70)

print("\nBEST MACRO F1")
print("-" * 70)
print(f"Threshold : {best_f1['Threshold']:.2f}")
print(f"Macro F1  : {best_f1['Macro F1']:.4f}")
print(f"Precision : {best_f1['Macro Precision']:.4f}")
print(f"Recall    : {best_f1['Macro Recall']:.4f}")


print("\nBEST MICRO F1")
print("-" * 70)
print(f"Threshold : {best_micro['Threshold']:.2f}")
print(f"Micro F1  : {best_micro['Micro F1']:.4f}")
print(f"Precision : {best_micro['Micro Precision']:.4f}")
print(f"Recall    : {best_micro['Micro Recall']:.4f}")


print("\nBEST PRIMARY ACCURACY")
print("-" * 70)
print(f"Threshold        : {best_accuracy['Threshold']:.2f}")
print(f"Primary Accuracy : {best_accuracy['Primary Accuracy']:.4f}")
print(
    f"Primary Accuracy : "
    f"{best_accuracy['Primary Accuracy'] * 100:.2f}%"
)


print("\n" + "=" * 70)
print("COMPLETE")
print("=" * 70)

print("\nResults saved to:")
print("threshold_results.csv")