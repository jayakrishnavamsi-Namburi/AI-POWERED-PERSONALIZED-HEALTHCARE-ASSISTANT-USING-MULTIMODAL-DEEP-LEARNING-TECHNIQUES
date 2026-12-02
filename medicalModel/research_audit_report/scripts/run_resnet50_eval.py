import os
import sys
sys.stdout.reconfigure(line_buffering=True)
import json
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms
from torchvision.models import resnet50
from PIL import Image, ImageFile
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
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

ImageFile.LOAD_TRUNCATED_IMAGES = True

ROOT_DIR = os.path.abspath(os.path.dirname(__file__))
OUT_DIR = os.path.join(ROOT_DIR, "research_audit_report", "resnet50_evaluation")
os.makedirs(OUT_DIR, exist_ok=True)

# Change cwd to xray_all_model
os.chdir(os.path.join(ROOT_DIR, "xray_all_model"))

MODEL_PATH_BEST = r"models/fracture_fracatlas_resnet50_v3_best.pth"
TEST_CSV = r"fracatlas/prepared/test.csv"

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"Executing ResNet-50 Evaluation on {device}...")

# Architecture verification
checkpoint = torch.load(MODEL_PATH_BEST, map_location=device)
print("Checkpoint keys:", list(checkpoint.keys()) if isinstance(checkpoint, dict) else "raw")

model = resnet50(weights=None)
model.fc = nn.Linear(model.fc.in_features, 1)

state_dict = checkpoint['model_state_dict'] if 'model_state_dict' in checkpoint else checkpoint
model.load_state_dict(state_dict)
model.to(device)
model.eval()

# Dataset
test_df = pd.read_csv(TEST_CSV)
total_images = len(test_df)
print(f"Total FracAtlas test images: {total_images}")
print("Class breakdown in test split:")
print(test_df['fractured'].value_counts())

test_transform = transforms.Compose([
    transforms.Resize((320, 320)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

class FracAtlasDataset(Dataset):
    def __init__(self, df, transform=None):
        self.df = df
        self.transform = transform

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        image_path = row['image_path']
        if not os.path.exists(image_path):
            image_path = os.path.join(r"fracatlas\extracted\FracAtlas\images", "Fractured" if row['fractured']==1 else "Non_fractured", row['image_id'])
        
        image = Image.open(image_path).convert("RGB")
        if self.transform:
            image = self.transform(image)
        label = torch.tensor(row['fractured'], dtype=torch.float32)
        return image, label, image_path

test_dataset = FracAtlasDataset(test_df, transform=test_transform)
test_loader = DataLoader(test_dataset, batch_size=16, shuffle=False, num_workers=0)

all_probs = []
all_targets = []
all_paths = []
successful_images = 0

with torch.no_grad():
    for images, labels, paths in test_loader:
        images = images.to(device)
        outputs = model(images).squeeze(1)
        probs = torch.sigmoid(outputs)
        all_probs.extend(probs.cpu().numpy().tolist())
        all_targets.extend(labels.numpy().tolist())
        all_paths.extend(paths)
        successful_images += images.size(0)

probs = np.array(all_probs)
targets = np.array(all_targets, dtype=int)

# Default threshold 0.50
preds_50 = (probs >= 0.50).astype(int)

# Threshold saved in checkpoint (if any) or 0.50
ckpt_threshold = checkpoint.get('threshold', 0.50)
if ckpt_threshold is None:
    ckpt_threshold = 0.50
preds_ckpt = (probs >= ckpt_threshold).astype(int)

acc_50 = accuracy_score(targets, preds_50)
p_50 = precision_score(targets, preds_50, zero_division=0)
r_50 = recall_score(targets, preds_50, zero_division=0)
f1_50 = f1_score(targets, preds_50, zero_division=0)
auc = roc_auc_score(targets, probs)
pr_auc = average_precision_score(targets, probs)

print(f"Successfully evaluated: {successful_images}/{total_images}")
print(f"Threshold: 0.50 -> Acc: {acc_50:.4f}, Prec: {p_50:.4f}, Rec: {r_50:.4f}, F1: {f1_50:.4f}, ROC-AUC: {auc:.4f}, PR-AUC: {pr_auc:.4f}")

cm = confusion_matrix(targets, preds_50)
tn, fp, fn, tp = cm.ravel()
print(f"Confusion Matrix (th=0.50): TN={tn}, FP={fp}, FN={fn}, TP={tp}")

# Save detailed predictions CSV
df_out = test_df.copy()
df_out['evaluated_path'] = all_paths
df_out['fracture_probability'] = probs
df_out['prediction_th050'] = preds_50
df_out['correct_th050'] = (preds_50 == targets)
df_out.to_csv(os.path.join(OUT_DIR, "resnet50_fracatlas_test_predictions.csv"), index=False)

# Save confusion matrix CSV and plot
df_cm = pd.DataFrame(cm, index=["Actual Non-Fractured (0)", "Actual Fractured (1)"],
                         columns=["Predicted Non-Fractured (0)", "Predicted Fractured (1)"])
df_cm.to_csv(os.path.join(OUT_DIR, "confusion_matrix.csv"))

plt.figure(figsize=(8, 6))
plt.imshow(cm, interpolation='nearest', cmap=plt.cm.Blues)
plt.title(f"ResNet-50 Fracture Classification on FracAtlas (Accuracy: {acc_50*100:.2f}%)")
plt.colorbar()
tick_marks = np.arange(2)
plt.xticks(tick_marks, ["Non-Fractured", "Fractured"])
plt.yticks(tick_marks, ["Non-Fractured", "Fractured"])

thresh = cm.max() / 2.
for i in range(cm.shape[0]):
    for j in range(cm.shape[1]):
        plt.text(j, i, format(cm[i, j], 'd'),
                 ha="center", va="center",
                 color="white" if cm[i, j] > thresh else "black")

plt.ylabel('Actual Label')
plt.xlabel('Predicted Label')
plt.tight_layout()
plt.savefig(os.path.join(OUT_DIR, "confusion_matrix.png"), dpi=300)
plt.close()

# Save metrics JSON
summary = {
    "model": "ResNet-50",
    "architecture": "torchvision.models.resnet50 (Bottleneck, 2048 in_features)",
    "dataset": "FracAtlas",
    "checkpoint": MODEL_PATH_BEST,
    "total_test_images": total_images,
    "non_fractured_ground_truth": int((targets == 0).sum()),
    "fractured_ground_truth": int((targets == 1).sum()),
    "successfully_evaluated": successful_images,
    "failed_or_skipped": 0,
    "threshold": 0.50,
    "accuracy": float(acc_50),
    "precision": float(p_50),
    "recall": float(r_50),
    "f1": float(f1_50),
    "roc_auc": float(auc),
    "pr_auc": float(pr_auc),
    "confusion_matrix": {
        "true_negatives": int(tn),
        "false_positives": int(fp),
        "false_negatives": int(fn),
        "true_positives": int(tp)
    }
}
with open(os.path.join(OUT_DIR, "resnet50_metrics.json"), "w") as f:
    json.dump(summary, f, indent=4)

print("ResNet-50 FracAtlas evaluation completed successfully!")
