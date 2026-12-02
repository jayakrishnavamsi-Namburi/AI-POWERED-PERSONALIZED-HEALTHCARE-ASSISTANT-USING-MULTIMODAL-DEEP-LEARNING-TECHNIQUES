import os
import json
import random

import numpy as np
import pandas as pd
import torch
import torch.nn as nn

from PIL import Image, ImageFile

from torch.utils.data import Dataset, DataLoader

from torchvision import transforms
from torchvision.models import resnet50, ResNet50_Weights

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


# ============================================================
# CONFIGURATION
# ============================================================

SEED = 42

IMAGE_SIZE = 320

BATCH_SIZE = 16

NUM_WORKERS = 0

# ------------------------------------------------------------
# Stage 1
# Train only classifier head
# ------------------------------------------------------------

STAGE1_EPOCHS = 5

STAGE1_LR = 1e-3

# ------------------------------------------------------------
# Stage 2
# Fine tune entire ResNet50
# ------------------------------------------------------------

STAGE2_EPOCHS = 20

STAGE2_LR = 1e-5

WEIGHT_DECAY = 1e-4

# ------------------------------------------------------------
# Early stopping
# ------------------------------------------------------------

PATIENCE = 6

# ------------------------------------------------------------
# Threshold
# ------------------------------------------------------------

DEFAULT_THRESHOLD = 0.50


# ============================================================
# PATHS
# ============================================================

TRAIN_CSV = r"fracatlas\prepared\train.csv"

VAL_CSV = r"fracatlas\prepared\val.csv"

TEST_CSV = r"fracatlas\prepared\test.csv"

MODEL_DIR = r"models"

RESULTS_DIR = r"results"

BEST_MODEL_PATH = (
    r"models\fracture_fracatlas_resnet50_v3_best.pth"
)

FINAL_MODEL_PATH = (
    r"models\fracture_fracatlas_resnet50_v3.pth"
)

HISTORY_PATH = (
    r"results\fracatlas_v3_training_history.csv"
)

VAL_PREDICTIONS_PATH = (
    r"results\fracatlas_v3_validation_predictions.csv"
)

TEST_PREDICTIONS_PATH = (
    r"results\fracatlas_v3_test_predictions.csv"
)

THRESHOLD_RESULTS_PATH = (
    r"results\fracatlas_v3_threshold_results.csv"
)

THRESHOLD_JSON_PATH = (
    r"results\fracatlas_v3_best_threshold.json"
)

TEST_SUMMARY_PATH = (
    r"results\fracatlas_v3_test_summary.json"
)


# ============================================================
# DEVICE
# ============================================================

DEVICE = torch.device(
    "cuda"
    if torch.cuda.is_available()
    else "cpu"
)


# ============================================================
# REPRODUCIBILITY
# ============================================================

def set_seed(seed=42):

    random.seed(seed)

    np.random.seed(seed)

    torch.manual_seed(seed)

    if torch.cuda.is_available():

        torch.cuda.manual_seed_all(seed)

    # Reproducibility
    torch.backends.cudnn.deterministic = True

    torch.backends.cudnn.benchmark = False


set_seed(SEED)


# ============================================================
# PIL SETTINGS
# ============================================================

ImageFile.LOAD_TRUNCATED_IMAGES = True


# ============================================================
# CREATE DIRECTORIES
# ============================================================

os.makedirs(
    MODEL_DIR,
    exist_ok=True
)

os.makedirs(
    RESULTS_DIR,
    exist_ok=True
)


# ============================================================
# PRINT CONFIGURATION
# ============================================================

print("=" * 70)

print("FRACATLAS MODEL 2 — V3 TRAINING")

print("=" * 70)

print()

print(f"Device       : {DEVICE}")

print(f"Image size   : {IMAGE_SIZE} x {IMAGE_SIZE}")

print(f"Batch size   : {BATCH_SIZE}")

print(f"Stage 1      : {STAGE1_EPOCHS} epochs")

print(f"Stage 2      : {STAGE2_EPOCHS} epochs")

print(f"Stage 1 LR   : {STAGE1_LR}")

print(f"Stage 2 LR   : {STAGE2_LR}")

print(f"Patience     : {PATIENCE}")

print()


# ============================================================
# DATASET
# ============================================================

class FracAtlasDataset(Dataset):

    def __init__(
        self,
        csv_path,
        transform=None
    ):

        self.data = pd.read_csv(
            csv_path
        )

        self.transform = transform

        print(
            f"Loaded {len(self.data)} images from "
            f"{csv_path}"
        )

    def __len__(self):

        return len(self.data)

    def __getitem__(
        self,
        index
    ):

        row = self.data.iloc[index]

        image_path = row["image_path"]

        label = int(
            row["fractured"]
        )

        # ----------------------------------------------------
        # LOAD IMAGE
        # ----------------------------------------------------

        image = Image.open(
            image_path
        ).convert(
            "RGB"
        )

        # ----------------------------------------------------
        # TRANSFORM
        # ----------------------------------------------------

        if self.transform is not None:

            image = self.transform(
                image
            )

        label = torch.tensor(
            label,
            dtype=torch.float32
        )

        return (
            image,
            label
        )


# ============================================================
# TRANSFORMS
# ============================================================

# ------------------------------------------------------------
# ImageNet normalization
# ------------------------------------------------------------

IMAGENET_MEAN = [
    0.485,
    0.456,
    0.406
]

IMAGENET_STD = [
    0.229,
    0.224,
    0.225
]


# ============================================================
# TRAIN TRANSFORM
# ============================================================

train_transform = transforms.Compose([

    transforms.Resize(
        (IMAGE_SIZE, IMAGE_SIZE)
    ),

    transforms.RandomHorizontalFlip(
        p=0.5
    ),

    transforms.RandomRotation(
        degrees=10
    ),

    transforms.RandomAffine(
        degrees=0,
        translate=(
            0.05,
            0.05
        ),
        scale=(
            0.90,
            1.10
        )
    ),

    transforms.ColorJitter(
        brightness=0.15,
        contrast=0.15
    ),

    transforms.ToTensor(),

    transforms.Normalize(
        mean=IMAGENET_MEAN,
        std=IMAGENET_STD
    )
])


# ============================================================
# VALIDATION / TEST TRANSFORM
# ============================================================

eval_transform = transforms.Compose([

    transforms.Resize(
        (IMAGE_SIZE, IMAGE_SIZE)
    ),

    transforms.ToTensor(),

    transforms.Normalize(
        mean=IMAGENET_MEAN,
        std=IMAGENET_STD
    )
])


# ============================================================
# LOAD DATASETS
# ============================================================

print()

print("=" * 70)

print("LOADING DATASETS")

print("=" * 70)

train_dataset = FracAtlasDataset(
    TRAIN_CSV,
    transform=train_transform
)

val_dataset = FracAtlasDataset(
    VAL_CSV,
    transform=eval_transform
)

test_dataset = FracAtlasDataset(
    TEST_CSV,
    transform=eval_transform
)


# ============================================================
# DATA LOADERS
# ============================================================

train_loader = DataLoader(
    train_dataset,
    batch_size=BATCH_SIZE,
    shuffle=True,
    num_workers=NUM_WORKERS,
    pin_memory=False
)

val_loader = DataLoader(
    val_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=NUM_WORKERS,
    pin_memory=False
)

test_loader = DataLoader(
    test_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=NUM_WORKERS,
    pin_memory=False
)


# ============================================================
# DATASET STATISTICS
# ============================================================

train_labels = (
    train_dataset.data["fractured"]
    .astype(int)
    .values
)

val_labels = (
    val_dataset.data["fractured"]
    .astype(int)
    .values
)

test_labels = (
    test_dataset.data["fractured"]
    .astype(int)
    .values
)


train_positive = int(
    train_labels.sum()
)

train_negative = int(
    len(train_labels) - train_positive
)

val_positive = int(
    val_labels.sum()
)

val_negative = int(
    len(val_labels) - val_positive
)

test_positive = int(
    test_labels.sum()
)

test_negative = int(
    len(test_labels) - test_positive
)


print()

print("Dataset statistics:")

print(
    f"TRAIN: {len(train_labels)} "
    f"| Not fractured: {train_negative} "
    f"| Fractured: {train_positive}"
)

print(
    f"VAL  : {len(val_labels)} "
    f"| Not fractured: {val_negative} "
    f"| Fractured: {val_positive}"
)

print(
    f"TEST : {len(test_labels)} "
    f"| Not fractured: {test_negative} "
    f"| Fractured: {test_positive}"
)

print()


# ============================================================
# POSITIVE CLASS WEIGHT
# ============================================================

pos_weight_value = (
    train_negative /
    train_positive
)

pos_weight = torch.tensor(
    [pos_weight_value],
    dtype=torch.float32,
    device=DEVICE
)

print(
    f"Positive class weight: "
    f"{pos_weight_value:.4f}"
)

print()


# ============================================================
# CREATE RESNET50
# ============================================================

print("=" * 70)

print("CREATING RESNET50")

print("=" * 70)

print()

weights = ResNet50_Weights.DEFAULT

model = resnet50(
    weights=weights
)

# ------------------------------------------------------------
# Replace classification head
# ------------------------------------------------------------

model.fc = nn.Linear(
    model.fc.in_features,
    1
)

model = model.to(
    DEVICE
)


# ============================================================
# LOSS FUNCTION
# ============================================================

criterion = nn.BCEWithLogitsLoss(
    pos_weight=pos_weight
)


# ============================================================
# METRIC FUNCTION
# ============================================================

def calculate_metrics(
    y_true,
    probabilities,
    threshold=0.50
):

    predictions = (
        probabilities >= threshold
    ).astype(int)

    accuracy = accuracy_score(
        y_true,
        predictions
    )

    precision = precision_score(
        y_true,
        predictions,
        zero_division=0
    )

    recall = recall_score(
        y_true,
        predictions,
        zero_division=0
    )

    f1 = f1_score(
        y_true,
        predictions,
        zero_division=0
    )

    try:

        auc = roc_auc_score(
            y_true,
            probabilities
        )

    except ValueError:

        auc = 0.0

    try:

        pr_auc = average_precision_score(
            y_true,
            probabilities
        )

    except ValueError:

        pr_auc = 0.0

    return {
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "auc": auc,
        "pr_auc": pr_auc
    }


# ============================================================
# TRAIN ONE EPOCH
# ============================================================

def train_one_epoch(
    model,
    loader,
    optimizer
):

    model.train()

    running_loss = 0.0

    all_labels = []

    all_probabilities = []

    for images, labels in loader:

        images = images.to(
            DEVICE
        )

        labels = labels.to(
            DEVICE
        )

        # ----------------------------------------------------
        # Clear gradients
        # ----------------------------------------------------

        optimizer.zero_grad()

        # ----------------------------------------------------
        # Forward
        # ----------------------------------------------------

        logits = model(
            images
        ).squeeze(
            1
        )

        # ----------------------------------------------------
        # Loss
        # ----------------------------------------------------

        loss = criterion(
            logits,
            labels
        )

        # ----------------------------------------------------
        # Backpropagation
        # ----------------------------------------------------

        loss.backward()

        # ----------------------------------------------------
        # Gradient clipping
        # ----------------------------------------------------

        torch.nn.utils.clip_grad_norm_(
            model.parameters(),
            max_norm=1.0
        )

        optimizer.step()

        # ----------------------------------------------------
        # Statistics
        # ----------------------------------------------------

        running_loss += (
            loss.item()
            * images.size(0)
        )

        probabilities = torch.sigmoid(
            logits
        )

        all_labels.extend(
            labels.detach()
            .cpu()
            .numpy()
        )

        all_probabilities.extend(
            probabilities.detach()
            .cpu()
            .numpy()
        )

    epoch_loss = (
        running_loss /
        len(loader.dataset)
    )

    all_labels = np.array(
        all_labels
    )

    all_probabilities = np.array(
        all_probabilities
    )

    metrics = calculate_metrics(
        all_labels,
        all_probabilities,
        threshold=0.50
    )

    return (
        epoch_loss,
        metrics
    )


# ============================================================
# VALIDATION
# ============================================================

def evaluate(
    model,
    loader
):

    model.eval()

    running_loss = 0.0

    all_labels = []

    all_probabilities = []

    with torch.no_grad():

        for images, labels in loader:

            images = images.to(
                DEVICE
            )

            labels = labels.to(
                DEVICE
            )

            logits = model(
                images
            ).squeeze(
                1
            )

            loss = criterion(
                logits,
                labels
            )

            running_loss += (
                loss.item()
                * images.size(0)
            )

            probabilities = torch.sigmoid(
                logits
            )

            all_labels.extend(
                labels.cpu()
                .numpy()
            )

            all_probabilities.extend(
                probabilities.cpu()
                .numpy()
            )

    epoch_loss = (
        running_loss /
        len(loader.dataset)
    )

    all_labels = np.array(
        all_labels
    )

    all_probabilities = np.array(
        all_probabilities
    )

    metrics = calculate_metrics(
        all_labels,
        all_probabilities,
        threshold=0.50
    )

    return (
        epoch_loss,
        metrics,
        all_labels,
        all_probabilities
    )


# ============================================================
# SAVE CHECKPOINT
# ============================================================

def save_checkpoint(
    path,
    epoch,
    model,
    optimizer,
    metrics
):

    torch.save(
        {
            "epoch": epoch,

            "model_state_dict":
                model.state_dict(),

            "optimizer_state_dict":
                optimizer.state_dict(),

            "metrics": metrics,

            "image_size":
                IMAGE_SIZE,

            "threshold":
                DEFAULT_THRESHOLD,

            "architecture":
                "resnet50",

            "dataset":
                "FracAtlas"
        },
        path
    )


# ============================================================
# TRAINING HISTORY
# ============================================================

history = []


# ============================================================
# STAGE 1 — HEAD ONLY
# ============================================================

print("=" * 70)

print("STAGE 1 — CLASSIFIER HEAD TRAINING")

print("=" * 70)

print()


# Freeze all layers
for parameter in model.parameters():

    parameter.requires_grad = False


# Unfreeze final layer
for parameter in model.fc.parameters():

    parameter.requires_grad = True


optimizer = torch.optim.AdamW(
    model.fc.parameters(),
    lr=STAGE1_LR,
    weight_decay=WEIGHT_DECAY
)


best_val_f1 = -1.0

best_epoch = 0

epochs_without_improvement = 0

global_epoch = 0


for epoch in range(
    1,
    STAGE1_EPOCHS + 1
):

    global_epoch += 1

    print(
        f"\nEpoch "
        f"{global_epoch}/"
        f"{STAGE1_EPOCHS + STAGE2_EPOCHS}"
    )

    # --------------------------------------------------------
    # Train
    # --------------------------------------------------------

    train_loss, train_metrics = (
        train_one_epoch(
            model,
            train_loader,
            optimizer
        )
    )

    # --------------------------------------------------------
    # Validation
    # --------------------------------------------------------

    val_loss, val_metrics, _, _ = (
        evaluate(
            model,
            val_loader
        )
    )

    print(
        f"Train Loss: {train_loss:.4f} | "
        f"Train F1: {train_metrics['f1'] * 100:.2f}%"
    )

    print(
        f"Val Loss:   {val_loss:.4f} | "
        f"Val Acc: {val_metrics['accuracy'] * 100:.2f}% | "
        f"Val Precision: {val_metrics['precision'] * 100:.2f}% | "
        f"Val Recall: {val_metrics['recall'] * 100:.2f}% | "
        f"Val F1: {val_metrics['f1'] * 100:.2f}% | "
        f"Val AUC: {val_metrics['auc']:.4f}"
    )

    history.append(
        {
            "epoch": global_epoch,
            "stage": 1,
            "train_loss": train_loss,
            "train_accuracy": train_metrics["accuracy"],
            "train_precision": train_metrics["precision"],
            "train_recall": train_metrics["recall"],
            "train_f1": train_metrics["f1"],
            "val_loss": val_loss,
            "val_accuracy": val_metrics["accuracy"],
            "val_precision": val_metrics["precision"],
            "val_recall": val_metrics["recall"],
            "val_f1": val_metrics["f1"],
            "val_auc": val_metrics["auc"],
            "val_pr_auc": val_metrics["pr_auc"]
        }
    )

    # --------------------------------------------------------
    # Save best
    # --------------------------------------------------------

    if val_metrics["f1"] > best_val_f1:

        best_val_f1 = val_metrics["f1"]

        best_epoch = global_epoch

        epochs_without_improvement = 0

        save_checkpoint(
            BEST_MODEL_PATH,
            global_epoch,
            model,
            optimizer,
            val_metrics
        )

        print(
            f"⭐ New best validation F1: "
            f"{best_val_f1 * 100:.2f}%"
        )

    else:

        epochs_without_improvement += 1


# ============================================================
# STAGE 2 — FULL FINE-TUNING
# ============================================================

print()

print("=" * 70)

print("STAGE 2 — FULL RESNET50 FINE-TUNING")

print("=" * 70)

print()


# Unfreeze entire network
for parameter in model.parameters():

    parameter.requires_grad = True


optimizer = torch.optim.AdamW(
    model.parameters(),
    lr=STAGE2_LR,
    weight_decay=WEIGHT_DECAY
)


# ------------------------------------------------------------
# Learning-rate scheduler
# ------------------------------------------------------------

scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
    optimizer,
    mode="max",
    factor=0.5,
    patience=2,
    min_lr=1e-7
)


# Reset early stopping counter
epochs_without_improvement = 0


for stage2_epoch in range(
    1,
    STAGE2_EPOCHS + 1
):

    global_epoch += 1

    print(
        f"\nEpoch "
        f"{global_epoch}/"
        f"{STAGE1_EPOCHS + STAGE2_EPOCHS}"
    )

    # --------------------------------------------------------
    # Train
    # --------------------------------------------------------

    train_loss, train_metrics = (
        train_one_epoch(
            model,
            train_loader,
            optimizer
        )
    )

    # --------------------------------------------------------
    # Validation
    # --------------------------------------------------------

    val_loss, val_metrics, _, _ = (
        evaluate(
            model,
            val_loader
        )
    )

    # --------------------------------------------------------
    # Scheduler
    # --------------------------------------------------------

    scheduler.step(
        val_metrics["f1"]
    )

    current_lr = (
        optimizer.param_groups[0]["lr"]
    )

    print(
        f"Train Loss: {train_loss:.4f} | "
        f"Train F1: {train_metrics['f1'] * 100:.2f}%"
    )

    print(
        f"Val Loss:   {val_loss:.4f} | "
        f"Val Acc: {val_metrics['accuracy'] * 100:.2f}% | "
        f"Val Precision: {val_metrics['precision'] * 100:.2f}% | "
        f"Val Recall: {val_metrics['recall'] * 100:.2f}% | "
        f"Val F1: {val_metrics['f1'] * 100:.2f}% | "
        f"Val AUC: {val_metrics['auc']:.4f}"
    )

    print(
        f"Learning Rate: {current_lr:.8f}"
    )

    history.append(
        {
            "epoch": global_epoch,
            "stage": 2,
            "train_loss": train_loss,
            "train_accuracy": train_metrics["accuracy"],
            "train_precision": train_metrics["precision"],
            "train_recall": train_metrics["recall"],
            "train_f1": train_metrics["f1"],
            "val_loss": val_loss,
            "val_accuracy": val_metrics["accuracy"],
            "val_precision": val_metrics["precision"],
            "val_recall": val_metrics["recall"],
            "val_f1": val_metrics["f1"],
            "val_auc": val_metrics["auc"],
            "val_pr_auc": val_metrics["pr_auc"],
            "learning_rate": current_lr
        }
    )

    # --------------------------------------------------------
    # Save best model
    # --------------------------------------------------------

    if val_metrics["f1"] > best_val_f1:

        best_val_f1 = val_metrics["f1"]

        best_epoch = global_epoch

        epochs_without_improvement = 0

        save_checkpoint(
            BEST_MODEL_PATH,
            global_epoch,
            model,
            optimizer,
            val_metrics
        )

        print(
            f"⭐ New best validation F1: "
            f"{best_val_f1 * 100:.2f}%"
        )

    else:

        epochs_without_improvement += 1

        print(
            f"No improvement "
            f"({epochs_without_improvement}/"
            f"{PATIENCE})"
        )

    # --------------------------------------------------------
    # Early stopping
    # --------------------------------------------------------

    if (
        epochs_without_improvement
        >= PATIENCE
    ):

        print()

        print(
            "🛑 Early stopping triggered."
        )

        break


# ============================================================
# SAVE TRAINING HISTORY
# ============================================================

history_df = pd.DataFrame(
    history
)

history_df.to_csv(
    HISTORY_PATH,
    index=False
)


# ============================================================
# LOAD BEST MODEL
# ============================================================

print()

print("=" * 70)

print("LOADING BEST VALIDATION MODEL")

print("=" * 70)

print()

best_checkpoint = torch.load(
    BEST_MODEL_PATH,
    map_location=DEVICE,
    weights_only=False
)

model.load_state_dict(
    best_checkpoint[
        "model_state_dict"
    ]
)

model.to(
    DEVICE
)

model.eval()


print(
    f"Best epoch: {best_checkpoint['epoch']}"
)

print(
    f"Best validation F1: "
    f"{best_checkpoint['metrics']['f1'] * 100:.2f}%"
)


# ============================================================
# VALIDATION PREDICTIONS
# ============================================================

print()

print("=" * 70)

print("GENERATING VALIDATION PREDICTIONS")

print("=" * 70)

print()

(
    val_loss,
    val_metrics,
    val_true,
    val_probabilities
) = evaluate(
    model,
    val_loader
)


val_prediction_df = (
    val_dataset.data.copy()
)

val_prediction_df[
    "fracture_probability"
] = val_probabilities

val_prediction_df[
    "prediction_050"
] = (
    val_probabilities >= 0.50
).astype(int)

val_prediction_df[
    "actual"
] = val_true.astype(int)

val_prediction_df.to_csv(
    VAL_PREDICTIONS_PATH,
    index=False
)


# ============================================================
# THRESHOLD OPTIMIZATION
# ============================================================

print()

print("=" * 70)

print("OPTIMIZING FRACTURE THRESHOLD")

print("=" * 70)

print()

threshold_results = []

thresholds = np.arange(
    0.10,
    0.91,
    0.01
)


for threshold in thresholds:

    metrics = calculate_metrics(
        val_true,
        val_probabilities,
        threshold=float(
            threshold
        )
    )

    threshold_results.append(
        {
            "threshold": float(
                threshold
            ),
            **metrics
        }
    )


threshold_df = pd.DataFrame(
    threshold_results
)


# ------------------------------------------------------------
# Best threshold based on validation F1
# ------------------------------------------------------------

best_threshold_row = (
    threshold_df
    .sort_values(
        "f1",
        ascending=False
    )
    .iloc[0]
)

best_threshold = float(
    best_threshold_row[
        "threshold"
    ]
)


threshold_df.to_csv(
    THRESHOLD_RESULTS_PATH,
    index=False
)


with open(
    THRESHOLD_JSON_PATH,
    "w"
) as f:

    json.dump(
        {
            "best_threshold":
                best_threshold,

            "validation_f1":
                float(
                    best_threshold_row[
                        "f1"
                    ]
                ),

            "validation_accuracy":
                float(
                    best_threshold_row[
                        "accuracy"
                    ]
                ),

            "validation_precision":
                float(
                    best_threshold_row[
                        "precision"
                    ]
                ),

            "validation_recall":
                float(
                    best_threshold_row[
                        "recall"
                    ]
                ),

            "selection_method":
                "Maximum validation F1"
        },
        f,
        indent=4
    )


print(
    f"Best validation threshold: "
    f"{best_threshold:.2f}"
)

print(
    f"Validation Accuracy: "
    f"{best_threshold_row['accuracy'] * 100:.2f}%"
)

print(
    f"Validation Precision: "
    f"{best_threshold_row['precision'] * 100:.2f}%"
)

print(
    f"Validation Recall: "
    f"{best_threshold_row['recall'] * 100:.2f}%"
)

print(
    f"Validation F1: "
    f"{best_threshold_row['f1'] * 100:.2f}%"
)


# ============================================================
# FINAL TEST EVALUATION
# ============================================================

print()

print("=" * 70)

print("FINAL TEST EVALUATION")

print("=" * 70)

print()

print(
    f"Using frozen validation threshold: "
    f"{best_threshold:.2f}"
)

print()


(
    test_loss,
    test_metrics_050,
    test_true,
    test_probabilities
) = evaluate(
    model,
    test_loader
)


# ------------------------------------------------------------
# Calculate final test metrics using validation threshold
# ------------------------------------------------------------

final_test_metrics = calculate_metrics(
    test_true,
    test_probabilities,
    threshold=best_threshold
)


# ============================================================
# CONFUSION MATRIX
# ============================================================

test_predictions = (
    test_probabilities
    >= best_threshold
).astype(int)


cm = confusion_matrix(
    test_true,
    test_predictions
)


# ============================================================
# CLASSIFICATION REPORT
# ============================================================

report = classification_report(
    test_true,
    test_predictions,
    target_names=[
        "Not Fractured",
        "Fractured"
    ],
    zero_division=0
)


# ============================================================
# PRINT FINAL RESULTS
# ============================================================

print(
    f"Test Accuracy : "
    f"{final_test_metrics['accuracy'] * 100:.2f}%"
)

print(
    f"Test Precision: "
    f"{final_test_metrics['precision'] * 100:.2f}%"
)

print(
    f"Test Recall   : "
    f"{final_test_metrics['recall'] * 100:.2f}%"
)

print(
    f"Test F1       : "
    f"{final_test_metrics['f1'] * 100:.2f}%"
)

print(
    f"Test ROC-AUC  : "
    f"{final_test_metrics['auc']:.4f}"
)

print(
    f"Test PR-AUC   : "
    f"{final_test_metrics['pr_auc']:.4f}"
)

print()

print("Confusion Matrix:")

print(
    cm
)

print()

print("Classification Report:")

print(
    report
)


# ============================================================
# SAVE TEST PREDICTIONS
# ============================================================

test_prediction_df = (
    test_dataset.data.copy()
)

test_prediction_df[
    "fracture_probability"
] = test_probabilities

test_prediction_df[
    "prediction"
] = test_predictions

test_prediction_df[
    "actual"
] = test_true.astype(int)

test_prediction_df[
    "correct"
] = (
    test_predictions
    ==
    test_true.astype(int)
)

test_prediction_df.to_csv(
    TEST_PREDICTIONS_PATH,
    index=False
)


# ============================================================
# SAVE TEST SUMMARY
# ============================================================

summary = {

    "model":
        "ResNet50",

    "version":
        "FracAtlas Model 2-v3",

    "dataset":
        "FracAtlas",

    "image_size":
        IMAGE_SIZE,

    "batch_size":
        BATCH_SIZE,

    "best_epoch":
        best_epoch,

    "validation_best_f1":
        float(best_val_f1),

    "validation_threshold":
        float(best_threshold),

    "test_accuracy":
        float(
            final_test_metrics[
                "accuracy"
            ]
        ),

    "test_precision":
        float(
            final_test_metrics[
                "precision"
            ]
        ),

    "test_recall":
        float(
            final_test_metrics[
                "recall"
            ]
        ),

    "test_f1":
        float(
            final_test_metrics[
                "f1"
            ]
        ),

    "test_roc_auc":
        float(
            final_test_metrics[
                "auc"
            ]
        ),

    "test_pr_auc":
        float(
            final_test_metrics[
                "pr_auc"
            ]
        ),

    "confusion_matrix":
        cm.tolist(),

    "model_path":
        BEST_MODEL_PATH
}


with open(
    TEST_SUMMARY_PATH,
    "w"
) as f:

    json.dump(
        summary,
        f,
        indent=4
    )


# ============================================================
# SAVE FINAL MODEL
# ============================================================

torch.save(
    {
        "model_state_dict":
            model.state_dict(),

        "architecture":
            "resnet50",

        "dataset":
            "FracAtlas",

        "version":
            "v3",

        "image_size":
            IMAGE_SIZE,

        "threshold":
            best_threshold,

        "best_epoch":
            best_epoch,

        "validation_f1":
            best_val_f1,

        "test_metrics":
            final_test_metrics
    },
    FINAL_MODEL_PATH
)


# ============================================================
# FINAL SUMMARY
# ============================================================

print()

print("=" * 70)

print("TRAINING COMPLETE")

print("=" * 70)

print()

print("MODEL 2-v3 RESULTS")

print(
    f"Architecture       : ResNet50"
)

print(
    f"Image Size         : "
    f"{IMAGE_SIZE} x {IMAGE_SIZE}"
)

print(
    f"Best Epoch         : "
    f"{best_epoch}"
)

print(
    f"Best Val F1        : "
    f"{best_val_f1 * 100:.2f}%"
)

print(
    f"Frozen Threshold   : "
    f"{best_threshold:.2f}"
)

print()

print(
    f"FINAL TEST ACCURACY: "
    f"{final_test_metrics['accuracy'] * 100:.2f}%"
)

print(
    f"FINAL TEST PRECISION: "
    f"{final_test_metrics['precision'] * 100:.2f}%"
)

print(
    f"FINAL TEST RECALL: "
    f"{final_test_metrics['recall'] * 100:.2f}%"
)

print(
    f"FINAL TEST F1: "
    f"{final_test_metrics['f1'] * 100:.2f}%"
)

print(
    f"FINAL TEST ROC-AUC: "
    f"{final_test_metrics['auc']:.4f}"
)

print()

print("Saved files:")

print(
    f"Best model : "
    f"{BEST_MODEL_PATH}"
)

print(
    f"Final model: "
    f"{FINAL_MODEL_PATH}"
)

print(
    f"History    : "
    f"{HISTORY_PATH}"
)

print(
    f"Thresholds : "
    f"{THRESHOLD_RESULTS_PATH}"
)

print(
    f"Test preds : "
    f"{TEST_PREDICTIONS_PATH}"
)

print(
    f"Summary    : "
    f"{TEST_SUMMARY_PATH}"
)

print()

print("=" * 70)

print("IMPORTANT")

print("=" * 70)

print()

print(
    "The test set was NOT used to select the threshold."
)

print(
    "The threshold was selected only from validation data."
)

print(
    "Therefore the final test metrics are an "
    "unbiased evaluation of this training run."
)

print()