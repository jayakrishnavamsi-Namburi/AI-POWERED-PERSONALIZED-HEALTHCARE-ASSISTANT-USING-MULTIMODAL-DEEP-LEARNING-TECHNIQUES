import os
import time
import random
import numpy as np
import pandas as pd

from PIL import Image, ImageFile

ImageFile.LOAD_TRUNCATED_IMAGES = True

import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from torchvision import models, transforms

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix
)

SEED = 42

random.seed(SEED)
np.random.seed(SEED)
torch.manual_seed(SEED)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATA_DIR = os.path.join(
    BASE_DIR,
    "fracatlas",
    "prepared"
)

MODEL_DIR = os.path.join(
    BASE_DIR,
    "models"
)

RESULT_DIR = os.path.join(
    BASE_DIR,
    "results"
)

os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(RESULT_DIR, exist_ok=True)

TRAIN_CSV = os.path.join(DATA_DIR, "train.csv")
VAL_CSV = os.path.join(DATA_DIR, "val.csv")
TEST_CSV = os.path.join(DATA_DIR, "test.csv")

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "fracture_fracatlas_resnet18.pth"
)

BEST_MODEL_PATH = os.path.join(
    MODEL_DIR,
    "fracture_fracatlas_resnet18_best.pth"
)

IMAGE_SIZE = 224
BATCH_SIZE = 32

HEAD_EPOCHS = 5
FINETUNE_EPOCHS = 10

HEAD_LR = 1e-3
FINETUNE_LR = 1e-5

NUM_WORKERS = 0


class FracAtlasDataset(Dataset):

    def __init__(self, csv_file, transform=None):

        self.data = pd.read_csv(csv_file)
        self.transform = transform

        self.data["image_path"] = self.data["image_path"].apply(
            lambda x: os.path.abspath(x)
        )

        self.data = self.data[
            self.data["image_path"].apply(os.path.exists)
        ].reset_index(drop=True)

        print(
            f"Loaded {len(self.data)} images from "
            f"{os.path.basename(csv_file)}"
        )

    def __len__(self):
        return len(self.data)

    def __getitem__(self, index):

        row = self.data.iloc[index]

        image_path = row["image_path"]

        try:
            image = Image.open(image_path).convert("RGB")
        except Exception as e:
            raise RuntimeError(
                f"Could not read image: {image_path}\n{e}"
            )

        if self.transform is not None:
            image = self.transform(image)

        label = torch.tensor(
            float(row["fractured"]),
            dtype=torch.float32
        )

        return image, label


train_transform = transforms.Compose([
    transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
    transforms.RandomHorizontalFlip(p=0.5),
    transforms.RandomRotation(degrees=7),
    transforms.ColorJitter(
        brightness=0.10,
        contrast=0.10
    ),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])


val_transform = transforms.Compose([
    transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])


print("=" * 70)
print("FracAtlas Model 2-v2 Training")
print("=" * 70)

print(f"Device: {DEVICE}")
print(f"PyTorch: {torch.__version__}")
print()

train_dataset = FracAtlasDataset(
    TRAIN_CSV,
    train_transform
)

val_dataset = FracAtlasDataset(
    VAL_CSV,
    val_transform
)

test_dataset = FracAtlasDataset(
    TEST_CSV,
    val_transform
)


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


train_labels = train_dataset.data["fractured"].values

num_not_fractured = np.sum(train_labels == 0)
num_fractured = np.sum(train_labels == 1)

print("Training class distribution:")
print(f"Not fractured: {num_not_fractured}")
print(f"Fractured:     {num_fractured}")

pos_weight_value = (
    num_not_fractured / num_fractured
)

print(
    f"Positive class weight: "
    f"{pos_weight_value:.4f}"
)

pos_weight = torch.tensor(
    [pos_weight_value],
    dtype=torch.float32,
    device=DEVICE
)


print()
print("Loading ResNet18...")

model = models.resnet18(
    weights=models.ResNet18_Weights.DEFAULT
)

model.fc = nn.Linear(
    model.fc.in_features,
    1
)

model = model.to(DEVICE)


criterion = nn.BCEWithLogitsLoss(
    pos_weight=pos_weight
)


def calculate_metrics(labels, probabilities, threshold=0.5):

    predictions = (
        probabilities >= threshold
    ).astype(int)

    accuracy = accuracy_score(
        labels,
        predictions
    )

    precision = precision_score(
        labels,
        predictions,
        zero_division=0
    )

    recall = recall_score(
        labels,
        predictions,
        zero_division=0
    )

    f1 = f1_score(
        labels,
        predictions,
        zero_division=0
    )

    try:
        auc = roc_auc_score(
            labels,
            probabilities
        )
    except Exception:
        auc = 0.0

    return (
        accuracy,
        precision,
        recall,
        f1,
        auc
    )


def train_one_epoch(
    model,
    loader,
    optimizer,
    criterion,
    epoch,
    total_epochs
):

    model.train()

    running_loss = 0.0
    total_samples = 0

    start_time = time.time()

    for batch_idx, (images, labels) in enumerate(loader):

        images = images.to(DEVICE)
        labels = labels.to(DEVICE)

        optimizer.zero_grad()

        outputs = model(images).squeeze(1)

        loss = criterion(
            outputs,
            labels
        )

        loss.backward()

        optimizer.step()

        batch_size = images.size(0)

        running_loss += (
            loss.item() * batch_size
        )

        total_samples += batch_size

        if (
            batch_idx == 0
            or (batch_idx + 1) % 10 == 0
            or batch_idx + 1 == len(loader)
        ):

            percent = (
                (batch_idx + 1)
                / len(loader)
                * 100
            )

            print(
                f"\rEpoch "
                f"{epoch}/{total_epochs} "
                f"[{percent:6.2f}%] "
                f"Batch "
                f"{batch_idx + 1}/"
                f"{len(loader)} "
                f"Loss: {loss.item():.4f}",
                end=""
            )

    print()

    epoch_loss = (
        running_loss / total_samples
    )

    elapsed = time.time() - start_time

    return epoch_loss, elapsed


@torch.no_grad()
def evaluate(
    model,
    loader,
    criterion,
    threshold=0.5
):

    model.eval()

    running_loss = 0.0
    total_samples = 0

    all_labels = []
    all_probabilities = []

    for images, labels in loader:

        images = images.to(DEVICE)
        labels = labels.to(DEVICE)

        outputs = model(images).squeeze(1)

        loss = criterion(
            outputs,
            labels
        )

        probabilities = torch.sigmoid(
            outputs
        )

        batch_size = images.size(0)

        running_loss += (
            loss.item() * batch_size
        )

        total_samples += batch_size

        all_labels.extend(
            labels.cpu().numpy()
        )

        all_probabilities.extend(
            probabilities.cpu().numpy()
        )

    loss = (
        running_loss / total_samples
    )

    labels = np.array(
        all_labels
    )

    probabilities = np.array(
        all_probabilities
    )

    accuracy, precision, recall, f1, auc = calculate_metrics(
        labels,
        probabilities,
        threshold
    )

    return (
        loss,
        accuracy,
        precision,
        recall,
        f1,
        auc,
        labels,
        probabilities
    )


def save_checkpoint(
    model,
    optimizer,
    epoch,
    val_f1,
    path
):

    checkpoint = {
        "epoch": epoch,
        "model_state_dict": model.state_dict(),
        "optimizer_state_dict": optimizer.state_dict(),
        "val_f1": val_f1
    }

    torch.save(
        checkpoint,
        path
    )


def run_stage(
    stage_name,
    epochs,
    learning_rate,
    start_epoch,
    total_epochs
):

    print()
    print("=" * 70)
    print(stage_name)
    print("=" * 70)

    optimizer = torch.optim.AdamW(
        model.parameters(),
        lr=learning_rate,
        weight_decay=1e-4
    )

    best_f1 = -1.0

    history = []

    for local_epoch in range(1, epochs + 1):

        epoch = start_epoch + local_epoch

        train_loss, train_time = train_one_epoch(
            model,
            train_loader,
            optimizer,
            criterion,
            epoch,
            total_epochs
        )

        (
            val_loss,
            val_accuracy,
            val_precision,
            val_recall,
            val_f1,
            val_auc,
            _,
            _
        ) = evaluate(
            model,
            val_loader,
            criterion,
            threshold=0.5
        )

        print(
            f"Epoch {epoch} | "
            f"Train Loss: {train_loss:.4f} | "
            f"Val Loss: {val_loss:.4f} | "
            f"Val Acc: {val_accuracy * 100:.2f}% | "
            f"Val Precision: {val_precision * 100:.2f}% | "
            f"Val Recall: {val_recall * 100:.2f}% | "
            f"Val F1: {val_f1 * 100:.2f}% | "
            f"Val AUC: {val_auc:.4f} | "
            f"Time: {train_time / 60:.2f} min"
        )

        history.append({
            "epoch": epoch,
            "train_loss": train_loss,
            "val_loss": val_loss,
            "val_accuracy": val_accuracy,
            "val_precision": val_precision,
            "val_recall": val_recall,
            "val_f1": val_f1,
            "val_auc": val_auc,
            "time_minutes": train_time / 60
        })

        if val_f1 > best_f1:

            best_f1 = val_f1

            save_checkpoint(
                model,
                optimizer,
                epoch,
                val_f1,
                BEST_MODEL_PATH
            )

            print(
                f"✓ Best model saved "
                f"(Val F1: {val_f1 * 100:.2f}%)"
            )

    return history


print()
print("=" * 70)
print("STAGE 1 — HEAD TRAINING")
print("=" * 70)

for parameter in model.parameters():
    parameter.requires_grad = False

for parameter in model.fc.parameters():
    parameter.requires_grad = True


stage1_history = run_stage(
    "Stage 1 — Classifier Head",
    HEAD_EPOCHS,
    HEAD_LR,
    0,
    HEAD_EPOCHS + FINETUNE_EPOCHS
)


print()
print("=" * 70)
print("STAGE 2 — FULL FINE-TUNING")
print("=" * 70)

for parameter in model.parameters():
    parameter.requires_grad = True


stage2_history = run_stage(
    "Stage 2 — Full ResNet18 Fine-Tuning",
    FINETUNE_EPOCHS,
    FINETUNE_LR,
    HEAD_EPOCHS,
    HEAD_EPOCHS + FINETUNE_EPOCHS
)


history = (
    stage1_history +
    stage2_history
)

history_df = pd.DataFrame(history)

history_path = os.path.join(
    RESULT_DIR,
    "fracatlas_training_history.csv"
)

history_df.to_csv(
    history_path,
    index=False
)


print()
print("=" * 70)
print("LOADING BEST VALIDATION MODEL")
print("=" * 70)

checkpoint = torch.load(
    BEST_MODEL_PATH,
    map_location=DEVICE
)

model.load_state_dict(
    checkpoint["model_state_dict"]
)

print(
    f"Best epoch: "
    f"{checkpoint['epoch']}"
)

print(
    f"Best validation F1: "
    f"{checkpoint['val_f1'] * 100:.2f}%"
)


print()
print("=" * 70)
print("FINAL VALIDATION RESULTS")
print("=" * 70)

(
    val_loss,
    val_accuracy,
    val_precision,
    val_recall,
    val_f1,
    val_auc,
    val_labels,
    val_probabilities
) = evaluate(
    model,
    val_loader,
    criterion,
    threshold=0.5
)

print(
    f"Accuracy:  {val_accuracy * 100:.2f}%"
)

print(
    f"Precision: {val_precision * 100:.2f}%"
)

print(
    f"Recall:    {val_recall * 100:.2f}%"
)

print(
    f"F1 Score:  {val_f1 * 100:.2f}%"
)

print(
    f"ROC-AUC:   {val_auc:.4f}"
)


print()
print("=" * 70)
print("FINAL TEST RESULTS")
print("=" * 70)

(
    test_loss,
    test_accuracy,
    test_precision,
    test_recall,
    test_f1,
    test_auc,
    test_labels,
    test_probabilities
) = evaluate(
    model,
    test_loader,
    criterion,
    threshold=0.5
)

print(
    f"Accuracy:  {test_accuracy * 100:.2f}%"
)

print(
    f"Precision: {test_precision * 100:.2f}%"
)

print(
    f"Recall:    {test_recall * 100:.2f}%"
)

print(
    f"F1 Score:  {test_f1 * 100:.2f}%"
)

print(
    f"ROC-AUC:   {test_auc:.4f}"
)


test_predictions = (
    test_probabilities >= 0.5
).astype(int)

cm = confusion_matrix(
    test_labels,
    test_predictions
)

print()
print("Confusion Matrix:")
print(cm)

test_results = pd.DataFrame({
    "label": test_labels.astype(int),
    "fracture_probability": test_probabilities,
    "prediction": test_predictions
})

test_results_path = os.path.join(
    RESULT_DIR,
    "fracatlas_test_predictions.csv"
)

test_results.to_csv(
    test_results_path,
    index=False
)


torch.save(
    {
        "model_state_dict": model.state_dict(),
        "num_classes": 1,
        "image_size": IMAGE_SIZE,
        "threshold": 0.5,
        "dataset": "FracAtlas"
    },
    MODEL_PATH
)


print()
print("=" * 70)
print("TRAINING COMPLETE")
print("=" * 70)

print()
print("Model saved:")
print(MODEL_PATH)

print()
print("Best checkpoint:")
print(BEST_MODEL_PATH)

print()
print("Training history:")
print(history_path)

print()
print("Test predictions:")
print(test_results_path)

print()
print("Done!")