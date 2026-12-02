import torch
import numpy as np
import pandas as pd

from torch.utils.data import DataLoader
from sklearn.metrics import precision_recall_fscore_support

from torchvision.models import resnet18

from dataset import XRayDataset, transform

# ============================================================
# CONFIG
# ============================================================

VAL_CSV = "dataset/val_split.csv"
MODEL_PATH = "models/body_part_resnet18.pth"

NUM_CLASSES = 22
THRESHOLD = 0.5

CLASS_NAMES = [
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
# DEVICE
# ============================================================

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

print("=" * 70)
print("CORRECT MULTI-LABEL MODEL EVALUATION")
print("=" * 70)

print("Device:", device)
print("Validation CSV:", VAL_CSV)
print("Model:", MODEL_PATH)


# ============================================================
# DATASET
# ============================================================

print("\nLoading validation dataset...")

val_dataset = XRayDataset(
    VAL_CSV,
    transform=transform
)

val_loader = DataLoader(
    val_dataset,
    batch_size=16,
    shuffle=False,
    num_workers=0
)

print("Validation images:", len(val_dataset))


# ============================================================
# MODEL
# ============================================================

print("\nLoading trained model...")

model = resnet18(weights=None)

model.fc = torch.nn.Linear(
    model.fc.in_features,
    NUM_CLASSES
)

state_dict = torch.load(
    MODEL_PATH,
    map_location=device
)

model.load_state_dict(state_dict)

model = model.to(device)
model.eval()

print("Model loaded successfully.")


# ============================================================
# PREDICTION
# ============================================================

all_targets = []
all_probs = []

print("\nRunning predictions...")

with torch.no_grad():

    for images, labels in val_loader:

        images = images.to(device)

        outputs = model(images)

        probabilities = torch.sigmoid(outputs)

        all_targets.append(labels.cpu().numpy())
        all_probs.append(probabilities.cpu().numpy())


y_true = np.concatenate(all_targets)
y_prob = np.concatenate(all_probs)

y_pred = (y_prob >= THRESHOLD).astype(int)


# ============================================================
# METRICS
# ============================================================

precision, recall, f1, support = precision_recall_fscore_support(
    y_true,
    y_pred,
    average=None,
    zero_division=0
)

macro_precision = precision.mean()
macro_recall = recall.mean()
macro_f1 = f1.mean()

micro_precision, micro_recall, micro_f1, _ = precision_recall_fscore_support(
    y_true,
    y_pred,
    average="micro",
    zero_division=0
)


# ============================================================
# RESULTS
# ============================================================

print("\n" + "=" * 70)
print("MULTI-LABEL VALIDATION RESULTS")
print("=" * 70)

print(f"Threshold:        {THRESHOLD}")
print(f"Macro Precision:  {macro_precision:.4f}")
print(f"Macro Recall:     {macro_recall:.4f}")
print(f"Macro F1:         {macro_f1:.4f}")

print(f"\nMicro Precision:  {micro_precision:.4f}")
print(f"Micro Recall:     {micro_recall:.4f}")
print(f"Micro F1:         {micro_f1:.4f}")


# ============================================================
# PER CLASS
# ============================================================

print("\n" + "=" * 70)
print("PER-CLASS MULTI-LABEL METRICS")
print("=" * 70)

for i, name in enumerate(CLASS_NAMES):

    print(
        f"{i:2d} {name:<20} "
        f"Precision: {precision[i]:.3f} "
        f"Recall: {recall[i]:.3f} "
        f"F1: {f1[i]:.3f} "
        f"Support: {support[i]}"
    )


# ============================================================
# PRIMARY BODY PART
# ============================================================
#
# For comparison with your previous single-label result,
# choose the highest probability class.
# ============================================================

primary_true = np.argmax(y_true, axis=1)
primary_pred = np.argmax(y_prob, axis=1)

primary_accuracy = np.mean(
    primary_true == primary_pred
)

print("\n" + "=" * 70)
print("PRIMARY BODY-PART ACCURACY")
print("=" * 70)

print(f"Primary Accuracy: {primary_accuracy:.4f}")
print(f"Primary Accuracy: {primary_accuracy * 100:.2f}%")


# ============================================================
# SAVE RESULTS
# ============================================================

results = pd.DataFrame({
    "class": CLASS_NAMES,
    "precision": precision,
    "recall": recall,
    "f1": f1,
    "support": support
})

results.to_csv(
    "evaluation_results_multilabel.csv",
    index=False
)

print("\nResults saved to:")
print("evaluation_results_multilabel.csv")

print("\n" + "=" * 70)
print("EVALUATION COMPLETE")
print("=" * 70)