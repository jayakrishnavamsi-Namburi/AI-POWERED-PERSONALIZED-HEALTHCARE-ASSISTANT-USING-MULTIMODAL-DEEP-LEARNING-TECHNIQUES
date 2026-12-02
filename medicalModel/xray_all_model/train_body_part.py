import os
import numpy as np
import pandas as pd
import torch
import torch.nn as nn

from torch.utils.data import DataLoader
from torchvision.models import resnet18, ResNet18_Weights
from sklearn.metrics import f1_score, precision_score, recall_score
from tqdm import tqdm

from dataset import XRayDataset, transform


# ============================================================
# CONFIGURATION
# ============================================================

TRAIN_CSV = "dataset/train_split.csv"
VAL_CSV = "dataset/val_split.csv"

MODEL_DIR = "models"
MODEL_PATH = os.path.join(MODEL_DIR, "body_part_resnet18.pth")

NUM_CLASSES = 22

IMAGE_SIZE = 224
BATCH_SIZE = 8

EPOCHS_STAGE1 = 5
EPOCHS_STAGE2 = 5

LEARNING_RATE_STAGE1 = 1e-3
LEARNING_RATE_STAGE2 = 1e-5

THRESHOLD = 0.5

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)


BODY_PARTS = [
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
# CREATE MODEL
# ============================================================

def create_model():

    weights = ResNet18_Weights.DEFAULT

    model = resnet18(weights=weights)

    # Replace ImageNet classification head
    model.fc = nn.Linear(
        model.fc.in_features,
        NUM_CLASSES
    )

    return model


# ============================================================
# CALCULATE POSITIVE CLASS WEIGHTS
# ============================================================

def calculate_pos_weights(csv_path):

    df = pd.read_csv(csv_path)

    counts = np.zeros(NUM_CLASSES)

    for target in df["Target"].astype(str):

        for label in target.split():

            class_id = int(label)

            counts[class_id] += 1

    total = len(df)

    # pos_weight = negative / positive
    pos_weights = []

    for count in counts:

        if count > 0:

            negative = total - count

            weight = negative / count

        else:

            weight = 1.0

        pos_weights.append(weight)

    return torch.tensor(
        pos_weights,
        dtype=torch.float32
    )


# ============================================================
# TRAIN ONE EPOCH
# ============================================================

def train_one_epoch(
    model,
    loader,
    criterion,
    optimizer
):

    model.train()

    running_loss = 0.0

    progress = tqdm(
        loader,
        desc="Training",
        leave=False
    )

    for images, labels in progress:

        images = images.to(DEVICE)

        labels = labels.to(DEVICE)

        optimizer.zero_grad()

        outputs = model(images)

        loss = criterion(
            outputs,
            labels
        )

        loss.backward()

        optimizer.step()

        running_loss += (
            loss.item() * images.size(0)
        )

        progress.set_postfix(
            loss=f"{loss.item():.4f}"
        )

    return running_loss / len(loader.dataset)


# ============================================================
# VALIDATION
# ============================================================

def validate(
    model,
    loader,
    criterion
):

    model.eval()

    running_loss = 0.0

    all_labels = []
    all_predictions = []

    with torch.no_grad():

        for images, labels in tqdm(
            loader,
            desc="Validation",
            leave=False
        ):

            images = images.to(DEVICE)

            labels = labels.to(DEVICE)

            outputs = model(images)

            loss = criterion(
                outputs,
                labels
            )

            running_loss += (
                loss.item() * images.size(0)
            )

            probabilities = torch.sigmoid(
                outputs
            )

            predictions = (
                probabilities >= THRESHOLD
            ).float()

            all_labels.append(
                labels.cpu().numpy()
            )

            all_predictions.append(
                predictions.cpu().numpy()
            )

    all_labels = np.vstack(all_labels)

    all_predictions = np.vstack(
        all_predictions
    )

    val_loss = (
        running_loss /
        len(loader.dataset)
    )

    macro_f1 = f1_score(
        all_labels,
        all_predictions,
        average="macro",
        zero_division=0
    )

    micro_f1 = f1_score(
        all_labels,
        all_predictions,
        average="micro",
        zero_division=0
    )

    macro_precision = precision_score(
        all_labels,
        all_predictions,
        average="macro",
        zero_division=0
    )

    macro_recall = recall_score(
        all_labels,
        all_predictions,
        average="macro",
        zero_division=0
    )

    return (
        val_loss,
        macro_f1,
        micro_f1,
        macro_precision,
        macro_recall,
        all_labels,
        all_predictions
    )


# ============================================================
# PRINT PER-CLASS RESULTS
# ============================================================

def print_class_metrics(
    labels,
    predictions
):

    print("\nPER-CLASS METRICS")
    print("=" * 75)

    f1 = f1_score(
        labels,
        predictions,
        average=None,
        zero_division=0
    )

    precision = precision_score(
        labels,
        predictions,
        average=None,
        zero_division=0
    )

    recall = recall_score(
        labels,
        predictions,
        average=None,
        zero_division=0
    )

    for i in range(NUM_CLASSES):

        print(
            f"{i:2d} "
            f"{BODY_PARTS[i]:20s} "
            f"Precision: {precision[i]:.3f} "
            f"Recall: {recall[i]:.3f} "
            f"F1: {f1[i]:.3f}"
        )


# ============================================================
# MAIN
# ============================================================

def main():

    print("=" * 75)
    print("X-RAY BODY PART CLASSIFIER")
    print("=" * 75)

    print(f"\nDevice: {DEVICE}")

    print(f"Training CSV: {TRAIN_CSV}")
    print(f"Validation CSV: {VAL_CSV}")

    # --------------------------------------------------------
    # Create model directory
    # --------------------------------------------------------

    os.makedirs(
        MODEL_DIR,
        exist_ok=True
    )

    # --------------------------------------------------------
    # Dataset
    # --------------------------------------------------------

    print("\nLoading datasets...")

    train_dataset = XRayDataset(
        TRAIN_CSV,
        transform=transform
    )

    val_dataset = XRayDataset(
        VAL_CSV,
        transform=transform
    )

    print(
        f"Training samples:   {len(train_dataset)}"
    )

    print(
        f"Validation samples: {len(val_dataset)}"
    )

    # --------------------------------------------------------
    # DataLoaders
    # --------------------------------------------------------

    train_loader = DataLoader(
        train_dataset,
        batch_size=BATCH_SIZE,
        shuffle=True,
        num_workers=0
    )

    val_loader = DataLoader(
        val_dataset,
        batch_size=BATCH_SIZE,
        shuffle=False,
        num_workers=0
    )

    # --------------------------------------------------------
    # Model
    # --------------------------------------------------------

    print("\nCreating ResNet18...")

    model = create_model()

    model = model.to(DEVICE)

    # --------------------------------------------------------
    # Class weights
    # --------------------------------------------------------

    print("\nCalculating class weights...")

    pos_weights = calculate_pos_weights(
        TRAIN_CSV
    )

    pos_weights = pos_weights.to(DEVICE)

    criterion = nn.BCEWithLogitsLoss(
        pos_weight=pos_weights
    )

    # ========================================================
    # STAGE 1
    # ========================================================

    print("\n" + "=" * 75)
    print("STAGE 1 — TRAIN CLASSIFICATION HEAD")
    print("=" * 75)

    # Freeze backbone

    for parameter in model.parameters():

        parameter.requires_grad = False

    # Unfreeze final classification layer

    for parameter in model.fc.parameters():

        parameter.requires_grad = True

    optimizer = torch.optim.Adam(
        model.fc.parameters(),
        lr=LEARNING_RATE_STAGE1
    )

    best_f1 = 0.0

    for epoch in range(
        EPOCHS_STAGE1
    ):

        print(
            f"\nEpoch "
            f"{epoch + 1}/{EPOCHS_STAGE1}"
        )

        train_loss = train_one_epoch(
            model,
            train_loader,
            criterion,
            optimizer
        )

        (
            val_loss,
            macro_f1,
            micro_f1,
            precision,
            recall,
            labels,
            predictions
        ) = validate(
            model,
            val_loader,
            criterion
        )

        print(
            f"Train Loss: {train_loss:.4f}"
        )

        print(
            f"Val Loss:   {val_loss:.4f}"
        )

        print(
            f"Macro F1:   {macro_f1:.4f}"
        )

        print(
            f"Micro F1:   {micro_f1:.4f}"
        )

        print(
            f"Precision:  {precision:.4f}"
        )

        print(
            f"Recall:     {recall:.4f}"
        )

        if macro_f1 > best_f1:

            best_f1 = macro_f1

            torch.save(
                model.state_dict(),
                MODEL_PATH
            )

            print(
                "✓ Best model saved."
            )

    # ========================================================
    # STAGE 2
    # ========================================================

    print("\n" + "=" * 75)
    print("STAGE 2 — FINE-TUNE RESNET18")
    print("=" * 75)

    # Unfreeze the later ResNet layers

    for parameter in model.layer4.parameters():

        parameter.requires_grad = True

    optimizer = torch.optim.Adam(
        filter(
            lambda p: p.requires_grad,
            model.parameters()
        ),
        lr=LEARNING_RATE_STAGE2
    )

    for epoch in range(
        EPOCHS_STAGE2
    ):

        print(
            f"\nFine-tuning Epoch "
            f"{epoch + 1}/{EPOCHS_STAGE2}"
        )

        train_loss = train_one_epoch(
            model,
            train_loader,
            criterion,
            optimizer
        )

        (
            val_loss,
            macro_f1,
            micro_f1,
            precision,
            recall,
            labels,
            predictions
        ) = validate(
            model,
            val_loader,
            criterion
        )

        print(
            f"Train Loss: {train_loss:.4f}"
        )

        print(
            f"Val Loss:   {val_loss:.4f}"
        )

        print(
            f"Macro F1:   {macro_f1:.4f}"
        )

        print(
            f"Micro F1:   {micro_f1:.4f}"
        )

        print(
            f"Precision:  {precision:.4f}"
        )

        print(
            f"Recall:     {recall:.4f}"
        )

        if macro_f1 > best_f1:

            best_f1 = macro_f1

            torch.save(
                model.state_dict(),
                MODEL_PATH
            )

            print(
                "✓ Best model saved."
            )

    # ========================================================
    # FINAL EVALUATION
    # ========================================================

    print("\n" + "=" * 75)
    print("FINAL VALIDATION")
    print("=" * 75)

    # Load best model

    model.load_state_dict(
        torch.load(
            MODEL_PATH,
            map_location=DEVICE
        )
    )

    (
        val_loss,
        macro_f1,
        micro_f1,
        precision,
        recall,
        labels,
        predictions
    ) = validate(
        model,
        val_loader,
        criterion
    )

    print(
        f"\nValidation Loss: {val_loss:.4f}"
    )

    print(
        f"Macro F1:        {macro_f1:.4f}"
    )

    print(
        f"Micro F1:        {micro_f1:.4f}"
    )

    print(
        f"Macro Precision:  {precision:.4f}"
    )

    print(
        f"Macro Recall:     {recall:.4f}"
    )

    print_class_metrics(
        labels,
        predictions
    )

    print("\n" + "=" * 75)
    print("TRAINING COMPLETE")
    print("=" * 75)

    print("\nBest model:")
    print(MODEL_PATH)

    print(
        f"\nBest Macro F1: {best_f1:.4f}"
    )


if __name__ == "__main__":
    main()