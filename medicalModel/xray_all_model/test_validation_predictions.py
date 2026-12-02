import pandas as pd
import torch
import torch.nn as nn
import numpy as np

from dataset import XRayDataset, transform, BODY_PARTS, NUM_CLASSES
from torchvision.models import resnet18
from torch.utils.data import DataLoader


# ============================================================
# CONFIG
# ============================================================

MODEL_PATH = "models/body_part_resnet18.pth"
VAL_CSV = "dataset/val_split.csv"

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

THRESHOLD = 0.80
BATCH_SIZE = 16


# ============================================================
# CREATE MODEL
# ============================================================

def create_model():

    model = resnet18(weights=None)

    model.fc = nn.Linear(
        model.fc.in_features,
        NUM_CLASSES
    )

    return model


# ============================================================
# LOAD MODEL
# ============================================================

print("=" * 70)
print("VALIDATION IMAGE PREDICTION TEST")
print("=" * 70)

print(f"Device: {DEVICE}")

print("\nLoading validation dataset...")

dataset = XRayDataset(
    VAL_CSV,
    transform=transform
)

loader = DataLoader(
    dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=0
)

print(f"Validation images: {len(dataset)}")


print("\nLoading trained model...")

model = create_model()

checkpoint = torch.load(
    MODEL_PATH,
    map_location=DEVICE
)

if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint:

    model.load_state_dict(
        checkpoint["model_state_dict"]
    )

else:

    model.load_state_dict(
        checkpoint
    )

model.to(DEVICE)
model.eval()

print("Model loaded successfully.")


# ============================================================
# PREDICTIONS
# ============================================================

all_probabilities = []
all_labels = []

print("\nRunning predictions...")

with torch.no_grad():

    for images, labels in loader:

        images = images.to(DEVICE)

        outputs = model(images)

        probabilities = torch.sigmoid(
            outputs
        )

        all_probabilities.append(
            probabilities.cpu().numpy()
        )

        all_labels.append(
            labels.numpy()
        )


probabilities = np.concatenate(
    all_probabilities
)

labels = np.concatenate(
    all_labels
)


# ============================================================
# PRIMARY PREDICTION
# ============================================================

correct = 0

results = []

for i in range(len(labels)):

    true_classes = np.where(
        labels[i] == 1
    )[0]

    predicted_id = np.argmax(
        probabilities[i]
    )

    confidence = probabilities[
        i,
        predicted_id
    ]

    is_correct = (
        predicted_id in true_classes
    )

    if is_correct:
        correct += 1

    true_names = [
        BODY_PARTS[x]
        for x in true_classes
    ]

    results.append({
        "Index": i,
        "Actual": ", ".join(true_names),
        "Predicted": BODY_PARTS[predicted_id],
        "Confidence": confidence * 100,
        "Correct": is_correct
    })


# ============================================================
# ACCURACY
# ============================================================

accuracy = correct / len(labels)

print(
    "\n" + "=" * 70
)

print(
    "VALIDATION PRIMARY PREDICTION RESULTS"
)

print(
    "=" * 70
)

print(
    f"Correct predictions : {correct}"
)

print(
    f"Total images        : {len(labels)}"
)

print(
    f"Wrong predictions   : {len(labels) - correct}"
)

print(
    f"Primary Accuracy    : {accuracy * 100:.2f}%"
)


# ============================================================
# FIRST 20 RESULTS
# ============================================================

print(
    "\n" + "=" * 70
)

print(
    "SAMPLE PREDICTIONS"
)

print(
    "=" * 70
)

for result in results[:20]:

    status = "✓ CORRECT" if result["Correct"] else "✗ WRONG"

    print(
        f"{result['Index']:3d} | "
        f"Actual: {result['Actual']:25s} | "
        f"Predicted: {result['Predicted']:20s} | "
        f"Confidence: {result['Confidence']:6.2f}% | "
        f"{status}"
    )


# ============================================================
# WRONG PREDICTIONS
# ============================================================

wrong = [
    r for r in results
    if not r["Correct"]
]

print(
    "\n" + "=" * 70
)

print(
    "WRONG PREDICTIONS"
)

print(
    "=" * 70
)

if len(wrong) == 0:

    print("No incorrect predictions!")

else:

    for result in wrong:

        print(
            f"Index {result['Index']:3d} | "
            f"Actual: {result['Actual']} | "
            f"Predicted: {result['Predicted']} | "
            f"Confidence: {result['Confidence']:.2f}%"
        )


# ============================================================
# SAVE RESULTS
# ============================================================

results_df = pd.DataFrame(results)

results_df.to_csv(
    "validation_predictions.csv",
    index=False
)

print(
    "\nResults saved to:"
)

print(
    "validation_predictions.csv"
)


print(
    "\n" + "=" * 70
)

print(
    "VALIDATION TEST COMPLETE"
)

print(
    "=" * 70
)