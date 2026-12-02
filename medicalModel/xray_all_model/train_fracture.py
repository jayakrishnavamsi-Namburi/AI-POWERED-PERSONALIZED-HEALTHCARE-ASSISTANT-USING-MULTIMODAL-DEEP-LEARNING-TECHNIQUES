import os
import copy
import time

import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms
from torchvision.models import resnet18, ResNet18_Weights

from PIL import ImageFile

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix
)


# ============================================================
# ALLOW TRUNCATED IMAGES
# ============================================================

ImageFile.LOAD_TRUNCATED_IMAGES = True


# ============================================================
# CONFIGURATION
# ============================================================

TRAIN_DIR = (
    r"fracture_dataset\archive (1)\Bone_Fracture_Binary_Classification"
    r"\Bone_Fracture_Binary_Classification\train"
)

VAL_DIR = (
    r"fracture_dataset\archive (1)\Bone_Fracture_Binary_Classification"
    r"\Bone_Fracture_Binary_Classification\val"
)

MODEL_DIR = "models"

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "fracture_resnet18.pth"
)

IMAGE_SIZE = 224

BATCH_SIZE = 32

# ------------------------------------------------------------
# STAGE 1
# ------------------------------------------------------------

HEAD_EPOCHS = 5
HEAD_LR = 1e-3

# ------------------------------------------------------------
# STAGE 2
# ------------------------------------------------------------

FINETUNE_EPOCHS = 10
FINETUNE_LR = 1e-5

# ------------------------------------------------------------
# DATA LOADER
# ------------------------------------------------------------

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
print("              X-RAY FRACTURE DETECTION")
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
# CHECK DATASET
# ============================================================

print()
print("=" * 75)
print("CHECKING DATASET")
print("=" * 75)

if not os.path.exists(TRAIN_DIR):

    raise FileNotFoundError(
        f"\nTraining directory not found:\n{TRAIN_DIR}"
    )


if not os.path.exists(VAL_DIR):

    raise FileNotFoundError(
        f"\nValidation directory not found:\n{VAL_DIR}"
    )


os.makedirs(
    MODEL_DIR,
    exist_ok=True
)


print()
print("Training directory:")
print(TRAIN_DIR)

print()
print("Validation directory:")
print(VAL_DIR)


# ============================================================
# TRANSFORMS
# ============================================================

train_transform = transforms.Compose([

    transforms.Resize(
        (IMAGE_SIZE, IMAGE_SIZE)
    ),

    transforms.RandomHorizontalFlip(
        p=0.5
    ),

    transforms.RandomRotation(
        degrees=7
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
# LOAD DATASETS
# ============================================================

print()
print("=" * 75)
print("LOADING DATASETS")
print("=" * 75)


train_dataset = datasets.ImageFolder(
    TRAIN_DIR,
    transform=train_transform
)


val_dataset = datasets.ImageFolder(
    VAL_DIR,
    transform=val_transform
)


print()
print("Classes:")
print(train_dataset.classes)


print()
print("Class mapping:")
print(train_dataset.class_to_idx)


print()
print(
    "Training images:",
    len(train_dataset)
)


print(
    "Validation images:",
    len(val_dataset)
)


# ============================================================
# CLASS DISTRIBUTION
# ============================================================

print()
print("=" * 75)
print("CLASS DISTRIBUTION")
print("=" * 75)


for class_index, class_name in enumerate(
    train_dataset.classes
):

    count = sum(
        1
        for label in train_dataset.targets
        if label == class_index
    )

    print(
        f"{class_name:20s}: {count}"
    )


print()

for class_index, class_name in enumerate(
    val_dataset.classes
):

    count = sum(
        1
        for label in val_dataset.targets
        if label == class_index
    )

    print(
        f"VAL {class_name:16s}: {count}"
    )


# ============================================================
# DATA LOADERS
# ============================================================

print()
print("Creating DataLoaders...")


train_loader = DataLoader(
    train_dataset,
    batch_size=BATCH_SIZE,
    shuffle=True,
    num_workers=NUM_WORKERS
)


val_loader = DataLoader(
    val_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=NUM_WORKERS
)


# ============================================================
# CREATE RESNET18
# ============================================================

print()
print("=" * 75)
print("CREATING RESNET18")
print("=" * 75)


print()
print("Loading ImageNet pretrained weights...")


model = resnet18(
    weights=ResNet18_Weights.DEFAULT
)


# Binary classifier
model.fc = nn.Linear(
    model.fc.in_features,
    1
)


model = model.to(DEVICE)


print()
print("ResNet18 created successfully.")

print("Output: Binary classification")


# ============================================================
# LOSS
# ============================================================

criterion = nn.BCEWithLogitsLoss()


# ============================================================
# TRAIN FUNCTION
# ============================================================

def train_one_epoch(
    model,
    loader,
    optimizer
):

    model.train()

    running_loss = 0.0

    total_images = 0

    total_batches = len(loader)

    print()

    print(
        f"Training batches: {total_batches}"
    )

    for batch_number, (images, labels) in enumerate(
        loader,
        start=1
    ):

        images = images.to(
            DEVICE
        )

        labels = labels.float().to(
            DEVICE
        )

        optimizer.zero_grad()

        logits = model(
            images
        ).squeeze(1)

        loss = criterion(
            logits,
            labels
        )

        loss.backward()

        optimizer.step()

        running_loss += (
            loss.item()
            * images.size(0)
        )

        total_images += (
            images.size(0)
        )

        # ----------------------------------------------------
        # PROGRESS
        # ----------------------------------------------------

        if (
            batch_number == 1
            or
            batch_number % 10 == 0
            or
            batch_number == total_batches
        ):

            percentage = (
                batch_number
                /
                total_batches
                *
                100
            )

            print(
                f"\rProgress: "
                f"{percentage:6.2f}% "
                f"({batch_number}/{total_batches}) "
                f"| Batch Loss: {loss.item():.4f}",
                end="",
                flush=True
            )

    print()

    return (
        running_loss /
        total_images
    )


# ============================================================
# VALIDATION FUNCTION
# ============================================================

def evaluate(
    model,
    loader
):

    model.eval()

    total_loss = 0.0

    total_images = 0

    all_labels = []

    all_probabilities = []


    with torch.no_grad():

        for images, labels in loader:

            images = images.to(
                DEVICE
            )

            labels = labels.float().to(
                DEVICE
            )

            logits = model(
                images
            ).squeeze(1)

            loss = criterion(
                logits,
                labels
            )

            probabilities = torch.sigmoid(
                logits
            )

            total_loss += (
                loss.item()
                * images.size(0)
            )

            total_images += (
                images.size(0)
            )

            all_labels.extend(
                labels.cpu().numpy()
            )

            all_probabilities.extend(
                probabilities.cpu().numpy()
            )


    val_loss = (
        total_loss /
        total_images
    )


    # --------------------------------------------------------
    # IMPORTANT
    #
    # ImageFolder mapping:
    #
    # fractured     = 0
    # not fractured = 1
    #
    # sigmoid output represents probability of class 1
    # = not fractured
    #
    # Therefore:
    #
    # fracture_probability = 1 - sigmoid_probability
    # --------------------------------------------------------

    fracture_probabilities = [
        1.0 - p
        for p in all_probabilities
    ]


    # Convert labels:
    #
    # fractured = 1
    # not fractured = 0

    fracture_labels = [
        1 if label == 0 else 0
        for label in all_labels
    ]


    # Prediction threshold

    fracture_predictions = [
        1 if p >= 0.5 else 0
        for p in fracture_probabilities
    ]


    # --------------------------------------------------------
    # METRICS
    # --------------------------------------------------------

    accuracy = accuracy_score(
        fracture_labels,
        fracture_predictions
    )


    precision = precision_score(
        fracture_labels,
        fracture_predictions,
        zero_division=0
    )


    recall = recall_score(
        fracture_labels,
        fracture_predictions,
        zero_division=0
    )


    f1 = f1_score(
        fracture_labels,
        fracture_predictions,
        zero_division=0
    )


    try:

        auc = roc_auc_score(
            fracture_labels,
            fracture_probabilities
        )

    except ValueError:

        auc = 0.0


    return (
        val_loss,
        accuracy,
        precision,
        recall,
        f1,
        auc,
        fracture_labels,
        fracture_predictions,
        fracture_probabilities
    )


# ============================================================
# BEST MODEL TRACKING
# ============================================================

best_f1 = -1.0

best_model_state = copy.deepcopy(
    model.state_dict()
)


# ============================================================
# STAGE 1
# ============================================================

print()
print("=" * 75)
print("STAGE 1 — TRAIN CLASSIFICATION HEAD")
print("=" * 75)

print()
print(
    f"Total Epochs: {HEAD_EPOCHS}"
)

print(
    f"Learning Rate: {HEAD_LR}"
)


# Freeze entire ResNet

for parameter in model.parameters():

    parameter.requires_grad = False


# Unfreeze only final layer

for parameter in model.fc.parameters():

    parameter.requires_grad = True


optimizer = torch.optim.Adam(
    model.fc.parameters(),
    lr=HEAD_LR
)


# ============================================================
# STAGE 1 EPOCH LOOP
# ============================================================

for epoch in range(
    HEAD_EPOCHS
):

    epoch_start = time.time()

    print()
    print("-" * 75)

    print(
        f"STAGE 1 | EPOCH "
        f"{epoch + 1}/{HEAD_EPOCHS}"
    )

    print("-" * 75)


    train_loss = train_one_epoch(
        model,
        train_loader,
        optimizer
    )


    (
        val_loss,
        accuracy,
        precision,
        recall,
        f1,
        auc,
        _,
        _,
        _
    ) = evaluate(
        model,
        val_loader
    )


    epoch_time = (
        time.time()
        -
        epoch_start
    )


    # --------------------------------------------------------
    # RESULTS
    # --------------------------------------------------------

    print()

    print(
        f"Train Loss : {train_loss:.4f}"
    )

    print(
        f"Val Loss   : {val_loss:.4f}"
    )

    print(
        f"Accuracy   : {accuracy * 100:.2f}%"
    )

    print(
        f"Precision  : {precision:.4f}"
    )

    print(
        f"Recall     : {recall:.4f}"
    )

    print(
        f"F1 Score   : {f1:.4f}"
    )

    print(
        f"ROC-AUC    : {auc:.4f}"
    )

    print(
        f"Time       : {epoch_time / 60:.2f} minutes"
    )


    if f1 > best_f1:

        best_f1 = f1

        best_model_state = copy.deepcopy(
            model.state_dict()
        )

        print()
        print("✓ BEST MODEL UPDATED")


# ============================================================
# STAGE 2
# ============================================================

print()
print("=" * 75)
print("STAGE 2 — FINE-TUNE RESNET18")
print("=" * 75)

print()
print(
    f"Total Epochs: {FINETUNE_EPOCHS}"
)

print(
    f"Learning Rate: {FINETUNE_LR}"
)


# Unfreeze entire model

for parameter in model.parameters():

    parameter.requires_grad = True


optimizer = torch.optim.Adam(
    model.parameters(),
    lr=FINETUNE_LR
)


# ============================================================
# STAGE 2 EPOCH LOOP
# ============================================================

for epoch in range(
    FINETUNE_EPOCHS
):

    epoch_start = time.time()

    print()
    print("-" * 75)

    print(
        f"STAGE 2 | EPOCH "
        f"{epoch + 1}/{FINETUNE_EPOCHS}"
    )

    print("-" * 75)


    train_loss = train_one_epoch(
        model,
        train_loader,
        optimizer
    )


    (
        val_loss,
        accuracy,
        precision,
        recall,
        f1,
        auc,
        _,
        _,
        _
    ) = evaluate(
        model,
        val_loader
    )


    epoch_time = (
        time.time()
        -
        epoch_start
    )


    # --------------------------------------------------------
    # RESULTS
    # --------------------------------------------------------

    print()

    print(
        f"Train Loss : {train_loss:.4f}"
    )

    print(
        f"Val Loss   : {val_loss:.4f}"
    )

    print(
        f"Accuracy   : {accuracy * 100:.2f}%"
    )

    print(
        f"Precision  : {precision:.4f}"
    )

    print(
        f"Recall     : {recall:.4f}"
    )

    print(
        f"F1 Score   : {f1:.4f}"
    )

    print(
        f"ROC-AUC    : {auc:.4f}"
    )

    print(
        f"Time       : {epoch_time / 60:.2f} minutes"
    )


    if f1 > best_f1:

        best_f1 = f1

        best_model_state = copy.deepcopy(
            model.state_dict()
        )

        print()
        print("✓ BEST MODEL UPDATED")


# ============================================================
# LOAD BEST MODEL
# ============================================================

print()
print("=" * 75)
print("LOADING BEST MODEL")
print("=" * 75)


model.load_state_dict(
    best_model_state
)


# ============================================================
# FINAL VALIDATION
# ============================================================

print()
print("=" * 75)
print("FINAL VALIDATION")
print("=" * 75)


(
    val_loss,
    accuracy,
    precision,
    recall,
    f1,
    auc,
    labels,
    predictions,
    probabilities
) = evaluate(
    model,
    val_loader
)


print()

print(
    f"Validation Loss : {val_loss:.4f}"
)

print(
    f"Accuracy        : {accuracy:.4f}"
)

print(
    f"Accuracy        : {accuracy * 100:.2f}%"
)

print(
    f"Precision       : {precision:.4f}"
)

print(
    f"Recall          : {recall:.4f}"
)

print(
    f"F1 Score        : {f1:.4f}"
)

print(
    f"ROC-AUC         : {auc:.4f}"
)


# ============================================================
# CONFUSION MATRIX
# ============================================================

cm = confusion_matrix(
    labels,
    predictions
)


print()
print("=" * 75)
print("CONFUSION MATRIX")
print("=" * 75)

print()

print(
    "                     Predicted"
)

print(
    "                  Not Fractured  Fractured"
)

print(
    f"Actual Not          {cm[0][0]:8d}    {cm[0][1]:8d}"
)

print(
    f"Actual Fractured    {cm[1][0]:8d}    {cm[1][1]:8d}"
)


# ============================================================
# SAVE MODEL
# ============================================================

print()
print("=" * 75)
print("SAVING MODEL")
print("=" * 75)


torch.save(
    model.state_dict(),
    MODEL_PATH
)


print()

print(
    "Model saved successfully:"
)

print(
    MODEL_PATH
)


# ============================================================
# FINAL SUMMARY
# ============================================================

print()
print("=" * 75)
print("          FRACTURE MODEL TRAINING COMPLETE")
print("=" * 75)

print()

print(
    "Training images   :",
    len(train_dataset)
)

print(
    "Validation images :",
    len(val_dataset)
)

print()

print(
    f"Best Validation F1 : {best_f1:.4f}"
)

print(
    f"Final Accuracy     : {accuracy * 100:.2f}%"
)

print(
    f"Final Precision    : {precision:.4f}"
)

print(
    f"Final Recall       : {recall:.4f}"
)

print(
    f"Final F1           : {f1:.4f}"
)

print(
    f"Final ROC-AUC      : {auc:.4f}"
)

print()

print("=" * 75)
print("IMPORTANT")
print("=" * 75)

print()

print(
    "The 506-image TEST set was NOT used."
)

print(
    "Do NOT use test images for training."
)

print(
    "Do NOT tune thresholds using the test set."
)

print()

print(
    "Training complete."
)

print("=" * 75)