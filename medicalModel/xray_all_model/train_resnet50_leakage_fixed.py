import os
import sys
import time
import random
import json

# Force line buffering so stdout appears immediately
sys.stdout.reconfigure(line_buffering=True)
sys.stderr.reconfigure(line_buffering=True)

import numpy as np
import pandas as pd
from PIL import Image, ImageFile

ImageFile.LOAD_TRUNCATED_IMAGES = True

import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from torchvision import models, transforms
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
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

# ============================================================
# CONFIGURATION
# ============================================================
SEED = 42
def set_seed(seed=42):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.deterministic = True
    torch.backends.cudnn.benchmark = False

set_seed(SEED)

IMAGE_SIZE = 224
BATCH_SIZE = 32
NUM_WORKERS = 0

STAGE1_EPOCHS = 5
STAGE1_LR = 1e-3

STAGE2_EPOCHS = 5
STAGE2_LR = 1e-5
WEIGHT_DECAY = 1e-4

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UNIFIED_DIR = os.path.join(BASE_DIR, "fracatlas_unified")
TRAIN_CSV = os.path.join(UNIFIED_DIR, "train.csv")
VAL_CSV = os.path.join(UNIFIED_DIR, "val.csv")
TEST_CSV = os.path.join(UNIFIED_DIR, "test.csv")

MODEL_DIR = os.path.join(BASE_DIR, "models")
RESULTS_DIR = os.path.join(BASE_DIR, "results")
os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(RESULTS_DIR, exist_ok=True)

BEST_MODEL_PATH = os.path.join(MODEL_DIR, "fracture_resnet50_leakage_fixed_best.pth")
FINAL_MODEL_PATH = os.path.join(MODEL_DIR, "fracture_resnet50_leakage_fixed_final.pth")
HISTORY_PATH = os.path.join(RESULTS_DIR, "resnet50_leakage_fixed_history.csv")
VAL_PRED_PATH = os.path.join(RESULTS_DIR, "resnet50_leakage_fixed_val_predictions.csv")
TEST_PRED_PATH = os.path.join(RESULTS_DIR, "resnet50_leakage_fixed_test_predictions.csv")
TEST_METRICS_PATH = os.path.join(RESULTS_DIR, "resnet50_leakage_fixed_test_metrics.json")
CONF_MATRIX_PATH = os.path.join(RESULTS_DIR, "resnet50_leakage_fixed_confusion_matrix.png")

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("=" * 70)
print("RESNET-50 TRAINING ON UNIFIED FRACATLAS SPLIT (LEAKAGE-FREE)")
print("=" * 70)
print(f"Device: {DEVICE}")
print(f"Train CSV: {TRAIN_CSV}")
print(f"Val CSV  : {VAL_CSV}")
print(f"Test CSV : {TEST_CSV}")
print(f"Batch size: {BATCH_SIZE}, Image size: {IMAGE_SIZE}x{IMAGE_SIZE}")

# ============================================================
# DATASET & TRANSFORMS
# ============================================================
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

train_transform = transforms.Compose([
    transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
    transforms.RandomHorizontalFlip(p=0.5),
    transforms.RandomRotation(degrees=10),
    transforms.ColorJitter(brightness=0.1, contrast=0.1),
    transforms.ToTensor(),
    transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD)
])

eval_transform = transforms.Compose([
    transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD)
])

class UnifiedFracAtlasDataset(Dataset):
    def __init__(self, csv_path, transform=None):
        self.data = pd.read_csv(csv_path)
        self.transform = transform
        
        # Verify file existence
        valid_rows = []
        for idx, row in self.data.iterrows():
            p = row["image_path"]
            if not os.path.isabs(p):
                p = os.path.join(BASE_DIR, p)
            if os.path.exists(p):
                valid_rows.append(row)
        self.data = pd.DataFrame(valid_rows).reset_index(drop=True)
        print(f"Loaded {len(self.data)} verified images from {os.path.basename(csv_path)}")

    def __len__(self):
        return len(self.data)

    def __getitem__(self, idx):
        row = self.data.iloc[idx]
        p = row["image_path"]
        if not os.path.isabs(p):
            p = os.path.join(BASE_DIR, p)
        img = Image.open(p).convert("RGB")
        if self.transform:
            img = self.transform(img)
        label = torch.tensor(float(row["fractured"]), dtype=torch.float32)
        return img, label, row["image_id"], p

train_dataset = UnifiedFracAtlasDataset(TRAIN_CSV, transform=train_transform)
val_dataset = UnifiedFracAtlasDataset(VAL_CSV, transform=eval_transform)
test_dataset = UnifiedFracAtlasDataset(TEST_CSV, transform=eval_transform)

train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True, num_workers=NUM_WORKERS)
val_loader = DataLoader(val_dataset, batch_size=BATCH_SIZE, shuffle=False, num_workers=NUM_WORKERS)
test_loader = DataLoader(test_dataset, batch_size=BATCH_SIZE, shuffle=False, num_workers=NUM_WORKERS)

train_labels = train_dataset.data["fractured"].astype(int).values
pos_count = int(train_labels.sum())
neg_count = int(len(train_labels) - pos_count)
pos_weight_val = neg_count / max(pos_count, 1)
print(f"Train stats: {len(train_labels)} total | Pos (Fractured): {pos_count} | Neg (Normal): {neg_count} | pos_weight: {pos_weight_val:.4f}")

pos_weight = torch.tensor([pos_weight_val], dtype=torch.float32, device=DEVICE)
criterion = nn.BCEWithLogitsLoss(pos_weight=pos_weight)

# ============================================================
# MODEL SETUP
# ============================================================
print("Initializing ResNet-50 with pretrained ImageNet weights...")
model = resnet50(weights=ResNet50_Weights.DEFAULT)
model.fc = nn.Linear(model.fc.in_features, 1)
model = model.to(DEVICE)

def compute_metrics(y_true, y_prob, threshold=0.5):
    y_pred = (y_prob >= threshold).astype(int)
    acc = accuracy_score(y_true, y_pred)
    prec = precision_score(y_true, y_pred, zero_division=0)
    rec = recall_score(y_true, y_pred, zero_division=0)
    f1 = f1_score(y_true, y_pred, zero_division=0)
    try:
        roc_auc = roc_auc_score(y_true, y_prob)
    except:
        roc_auc = 0.5
    try:
        pr_auc = average_precision_score(y_true, y_prob)
    except:
        pr_auc = 0.0
    return {
        "accuracy": float(acc),
        "precision": float(prec),
        "recall": float(rec),
        "f1": float(f1),
        "roc_auc": float(roc_auc),
        "pr_auc": float(pr_auc)
    }

def train_one_epoch(model, loader, optimizer, epoch_num, total_epochs):
    model.train()
    running_loss = 0.0
    all_y = []
    all_p = []
    t0 = time.time()
    for batch_i, (images, labels, _, _) in enumerate(loader):
        images = images.to(DEVICE)
        labels = labels.to(DEVICE)
        
        optimizer.zero_grad()
        logits = model(images).squeeze(1)
        loss = criterion(logits, labels)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
        optimizer.step()
        
        running_loss += loss.item() * images.size(0)
        probs = torch.sigmoid(logits).detach().cpu().numpy()
        all_y.extend(labels.detach().cpu().numpy())
        all_p.extend(probs)
        
        if (batch_i + 1) % 30 == 0 or (batch_i + 1) == len(loader):
            elapsed = time.time() - t0
            print(f"  Epoch [{epoch_num}/{total_epochs}] Batch [{batch_i+1}/{len(loader)}] Loss: {loss.item():.4f} Elapsed: {elapsed:.1f}s")
            
    epoch_loss = running_loss / len(loader.dataset)
    metrics = compute_metrics(np.array(all_y), np.array(all_p))
    return epoch_loss, metrics

def evaluate(model, loader, threshold=0.5):
    model.eval()
    running_loss = 0.0
    all_y = []
    all_p = []
    all_ids = []
    all_paths = []
    with torch.no_grad():
        for images, labels, img_ids, img_paths in loader:
            images = images.to(DEVICE)
            labels = labels.to(DEVICE)
            logits = model(images).squeeze(1)
            loss = criterion(logits, labels)
            running_loss += loss.item() * images.size(0)
            probs = torch.sigmoid(logits).cpu().numpy()
            all_y.extend(labels.cpu().numpy())
            all_p.extend(probs)
            all_ids.extend(img_ids)
            all_paths.extend(img_paths)
            
    epoch_loss = running_loss / len(loader.dataset)
    all_y = np.array(all_y)
    all_p = np.array(all_p)
    metrics = compute_metrics(all_y, all_p, threshold=threshold)
    return epoch_loss, metrics, all_y, all_p, all_ids, all_paths

# ============================================================
# TRAINING PIPELINE
# ============================================================
history = []
best_val_f1 = -1.0
best_epoch = 0

total_epochs = STAGE1_EPOCHS + STAGE2_EPOCHS

print("\n--- STAGE 1: Classifier Head Only (Freeze Backbone) ---")
for param in model.parameters():
    param.requires_grad = False
for param in model.fc.parameters():
    param.requires_grad = True

optimizer_stage1 = torch.optim.AdamW(model.fc.parameters(), lr=STAGE1_LR, weight_decay=WEIGHT_DECAY)

for epoch in range(1, STAGE1_EPOCHS + 1):
    print(f"\n>>> Epoch {epoch}/{total_epochs} (Stage 1)")
    t0 = time.time()
    trn_loss, trn_m = train_one_epoch(model, train_loader, optimizer_stage1, epoch, total_epochs)
    val_loss, val_m, val_y, val_p, val_ids, val_paths = evaluate(model, val_loader)
    dur = time.time() - t0
    
    print(f"Trn Loss: {trn_loss:.4f} | Acc: {trn_m['accuracy']:.4f} | F1: {trn_m['f1']:.4f} | Recall: {trn_m['recall']:.4f} | AUC: {trn_m['roc_auc']:.4f}")
    print(f"Val Loss: {val_loss:.4f} | Acc: {val_m['accuracy']:.4f} | F1: {val_m['f1']:.4f} | Recall: {val_m['recall']:.4f} | AUC: {val_m['roc_auc']:.4f} ({dur:.1f}s)")
    
    history.append({
        "epoch": epoch,
        "stage": 1,
        "train_loss": trn_loss,
        "train_accuracy": trn_m["accuracy"],
        "train_f1": trn_m["f1"],
        "train_recall": trn_m["recall"],
        "val_loss": val_loss,
        "val_accuracy": val_m["accuracy"],
        "val_precision": val_m["precision"],
        "val_recall": val_m["recall"],
        "val_f1": val_m["f1"],
        "val_roc_auc": val_m["roc_auc"],
        "val_pr_auc": val_m["pr_auc"]
    })
    
    if val_m["f1"] > best_val_f1:
        best_val_f1 = val_m["f1"]
        best_epoch = epoch
        torch.save({
            "epoch": epoch,
            "model_state_dict": model.state_dict(),
            "metrics": val_m,
            "threshold": 0.5,
            "architecture": "resnet50",
            "pos_weight": pos_weight_val
        }, BEST_MODEL_PATH)
        print(f"  * Best model saved with Val F1: {best_val_f1:.4f}")

print("\n--- STAGE 2: Fine-Tuning Layer4 + Classifier Head ---")
for param in model.layer4.parameters():
    param.requires_grad = True

optimizer_stage2 = torch.optim.AdamW(
    [
        {"params": model.layer4.parameters(), "lr": STAGE2_LR},
        {"params": model.fc.parameters(), "lr": STAGE2_LR * 5}
    ],
    weight_decay=WEIGHT_DECAY
)

for epoch in range(STAGE1_EPOCHS + 1, total_epochs + 1):
    print(f"\n>>> Epoch {epoch}/{total_epochs} (Stage 2)")
    t0 = time.time()
    trn_loss, trn_m = train_one_epoch(model, train_loader, optimizer_stage2, epoch, total_epochs)
    val_loss, val_m, val_y, val_p, val_ids, val_paths = evaluate(model, val_loader)
    dur = time.time() - t0
    
    print(f"Trn Loss: {trn_loss:.4f} | Acc: {trn_m['accuracy']:.4f} | F1: {trn_m['f1']:.4f} | Recall: {trn_m['recall']:.4f} | AUC: {trn_m['roc_auc']:.4f}")
    print(f"Val Loss: {val_loss:.4f} | Acc: {val_m['accuracy']:.4f} | F1: {val_m['f1']:.4f} | Recall: {val_m['recall']:.4f} | AUC: {val_m['roc_auc']:.4f} ({dur:.1f}s)")
    
    history.append({
        "epoch": epoch,
        "stage": 2,
        "train_loss": trn_loss,
        "train_accuracy": trn_m["accuracy"],
        "train_f1": trn_m["f1"],
        "train_recall": trn_m["recall"],
        "val_loss": val_loss,
        "val_accuracy": val_m["accuracy"],
        "val_precision": val_m["precision"],
        "val_recall": val_m["recall"],
        "val_f1": val_m["f1"],
        "val_roc_auc": val_m["roc_auc"],
        "val_pr_auc": val_m["pr_auc"]
    })
    
    if val_m["f1"] > best_val_f1:
        best_val_f1 = val_m["f1"]
        best_epoch = epoch
        torch.save({
            "epoch": epoch,
            "model_state_dict": model.state_dict(),
            "metrics": val_m,
            "threshold": 0.5,
            "architecture": "resnet50",
            "pos_weight": pos_weight_val
        }, BEST_MODEL_PATH)
        print(f"  * Best model saved with Val F1: {best_val_f1:.4f}")

# Save final history
history_df = pd.DataFrame(history)
history_df.to_csv(HISTORY_PATH, index=False)
print(f"\nTraining complete. History saved to {HISTORY_PATH}")
print(f"Best checkpoint at epoch {best_epoch} with Val F1: {best_val_f1:.4f}")

# Save final checkpoint
torch.save({
    "epoch": total_epochs,
    "model_state_dict": model.state_dict(),
    "metrics": val_m,
    "threshold": 0.5,
    "architecture": "resnet50",
    "pos_weight": pos_weight_val
}, FINAL_MODEL_PATH)

# ============================================================
# EVALUATION ON HELD-OUT TEST SET
# ============================================================
print("\n" + "=" * 70)
print("EVALUATING BEST CHECKPOINT ON HELD-OUT TEST SET (612 IMAGES)")
print("=" * 70)

checkpoint = torch.load(BEST_MODEL_PATH, map_location=DEVICE)
model.load_state_dict(checkpoint["model_state_dict"])
model.eval()

# Check threshold on validation set first to find optimal threshold if needed
_, _, val_y, val_p, _, _ = evaluate(model, val_loader)
thresholds = np.linspace(0.1, 0.9, 17)
best_th = 0.5
best_th_f1 = -1
for th in thresholds:
    m = compute_metrics(val_y, val_p, threshold=th)
    if m["f1"] > best_th_f1:
        best_th_f1 = m["f1"]
        best_th = th
print(f"Optimal threshold on validation set: {best_th:.2f} (Val F1: {best_th_f1:.4f})")

# Evaluate on test set at default (0.50) and optimal threshold
test_loss, test_m_def, test_y, test_p, test_ids, test_paths = evaluate(model, test_loader, threshold=0.50)
test_m_opt = compute_metrics(test_y, test_p, threshold=best_th)

print("\n--- TEST SET RESULTS (threshold = 0.50) ---")
print(f"Test Loss      : {test_loss:.4f}")
print(f"Test Accuracy  : {test_m_def['accuracy']:.4f}")
print(f"Test Precision : {test_m_def['precision']:.4f}")
print(f"Test Recall    : {test_m_def['recall']:.4f}")
print(f"Test F1        : {test_m_def['f1']:.4f}")
print(f"Test ROC-AUC   : {test_m_def['roc_auc']:.4f}")
print(f"Test PR-AUC    : {test_m_def['pr_auc']:.4f}")

print(f"\n--- TEST SET RESULTS (threshold = {best_th:.2f}) ---")
print(f"Test Accuracy  : {test_m_opt['accuracy']:.4f}")
print(f"Test Precision : {test_m_opt['precision']:.4f}")
print(f"Test Recall    : {test_m_opt['recall']:.4f}")
print(f"Test F1        : {test_m_opt['f1']:.4f}")

# Confusion matrix at 0.50
y_pred_def = (test_p >= 0.50).astype(int)
cm_def = confusion_matrix(test_y, y_pred_def)
tn, fp, fn, tp = cm_def.ravel()
print(f"\nConfusion Matrix (threshold=0.50):")
print(f"  TN: {tn}, FP: {fp}, FN: {fn}, TP: {tp}")

# Confusion matrix at best_th
y_pred_opt = (test_p >= best_th).astype(int)
cm_opt = confusion_matrix(test_y, y_pred_opt)
tn_opt, fp_opt, fn_opt, tp_opt = cm_opt.ravel()
print(f"Confusion Matrix (threshold={best_th:.2f}):")
print(f"  TN: {tn_opt}, FP: {fp_opt}, FN: {fn_opt}, TP: {tp_opt}")

# Save test predictions CSV
test_pred_df = pd.DataFrame({
    "image_id": test_ids,
    "image_path": test_paths,
    "ground_truth": test_y,
    "fracture_probability": test_p,
    "predicted_label_th50": y_pred_def,
    "predicted_label_opt": y_pred_opt
})
test_pred_df.to_csv(TEST_PRED_PATH, index=False)
print(f"Saved test predictions to: {TEST_PRED_PATH}")

# Save detailed metrics JSON
metrics_dict = {
    "model": "ResNet-50",
    "dataset": "FracAtlas (Unified Leakage-Free)",
    "best_epoch": int(best_epoch),
    "best_val_f1": float(best_val_f1),
    "optimal_threshold": float(best_th),
    "test_threshold_0.50": {
        "accuracy": float(test_m_def["accuracy"]),
        "precision": float(test_m_def["precision"]),
        "recall": float(test_m_def["recall"]),
        "f1": float(test_m_def["f1"]),
        "roc_auc": float(test_m_def["roc_auc"]),
        "pr_auc": float(test_m_def["pr_auc"]),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
        "tp": int(tp),
        "total": len(test_y)
    },
    "test_threshold_opt": {
        "threshold": float(best_th),
        "accuracy": float(test_m_opt["accuracy"]),
        "precision": float(test_m_opt["precision"]),
        "recall": float(test_m_opt["recall"]),
        "f1": float(test_m_opt["f1"]),
        "tn": int(tn_opt),
        "fp": int(fp_opt),
        "fn": int(fn_opt),
        "tp": int(tp_opt),
        "total": len(test_y)
    }
}
with open(TEST_METRICS_PATH, "w") as f:
    json.dump(metrics_dict, f, indent=4)
print(f"Saved test metrics to: {TEST_METRICS_PATH}")

# Plot confusion matrix
fig, ax = plt.subplots(figsize=(6, 5))
cax = ax.matshow(cm_def, cmap=plt.cm.Blues, alpha=0.7)
for i in range(2):
    for j in range(2):
        ax.text(x=j, y=i, s=str(cm_def[i, j]), va='center', ha='center', size='xx-large')
plt.xlabel('Predicted Label', fontsize=12)
plt.ylabel('True Label', fontsize=12)
plt.xticks([0, 1], ['Normal (0)', 'Fracture (1)'])
plt.yticks([0, 1], ['Normal (0)', 'Fracture (1)'])
plt.title('ResNet-50 Test Confusion Matrix (Th=0.50)', fontsize=14, pad=20)
plt.tight_layout()
plt.savefig(CONF_MATRIX_PATH, dpi=150)
plt.close()
print(f"Saved confusion matrix plot to: {CONF_MATRIX_PATH}")
print("=" * 70)
print("RESNET-50 TRAINING & EVALUATION COMPLETED SUCCESSFULLY")
print("=" * 70)
