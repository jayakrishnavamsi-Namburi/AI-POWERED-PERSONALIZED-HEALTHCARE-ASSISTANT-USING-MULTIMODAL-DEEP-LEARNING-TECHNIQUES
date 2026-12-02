import os
import sys
sys.stdout.reconfigure(line_buffering=True)
import json
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision.models import resnet18
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from sklearn.metrics import (
    precision_recall_fscore_support,
    accuracy_score,
    confusion_matrix,
    classification_report
)

ROOT_DIR = os.path.abspath(os.path.dirname(__file__))
OUT_DIR = os.path.join(ROOT_DIR, "research_audit_report", "resnet18_evaluation")
os.makedirs(OUT_DIR, exist_ok=True)

# Change cwd to xray_all_model so relative paths inside dataset match
os.chdir(os.path.join(ROOT_DIR, "xray_all_model"))
sys.path.append(os.getcwd())

from dataset import XRayDataset, transform, NUM_CLASSES, BODY_PARTS

TEST_CSV = r"dataset/test_split.csv"
MODEL_PATH = r"models/body_part_resnet18.pth"

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"Executing ResNet-18 Evaluation on {device}...")

# 1. Model architecture verification
model = resnet18(weights=None)
model.fc = nn.Linear(model.fc.in_features, NUM_CLASSES)
state_dict = torch.load(MODEL_PATH, map_location=device)
model.load_state_dict(state_dict)
model.to(device)
model.eval()

# 2. Dataset loading
df_test = pd.read_csv(TEST_CSV)
total_images = len(df_test)
print(f"Total test images in split: {total_images}")

test_dataset = XRayDataset(TEST_CSV, transform=transform)
test_loader = DataLoader(test_dataset, batch_size=16, shuffle=False, num_workers=0)

# Check each image loading
failed_images = 0
for idx, row in df_test.iterrows():
    p = row['image_path']
    full_p = os.path.join('xray_all_model', p) if not os.path.exists(p) else p
    if not os.path.exists(full_p):
        failed_images += 1

print(f"Failed / missing images on disk: {failed_images}")

# Inference
all_probs = []
all_targets = []
successful_images = 0

with torch.no_grad():
    for images, labels in test_loader:
        images = images.to(device)
        outputs = model(images)
        probs = torch.sigmoid(outputs)
        all_probs.append(probs.cpu().numpy())
        all_targets.append(labels.numpy())
        successful_images += images.size(0)

probs = np.concatenate(all_probs, axis=0)
targets = np.concatenate(all_targets, axis=0)

# Predictions with threshold 0.80 (from evaluate_test_set.py) and primary predictions (argmax)
threshold = 0.80
multilabel_preds = (probs >= threshold).astype(int)

# Primary metrics
primary_actuals = [int(np.argmax(t)) for t in targets]
primary_preds = [int(np.argmax(p)) for p in probs]
primary_confs = [float(probs[i][primary_preds[i]]) for i in range(len(probs))]

primary_acc = accuracy_score(primary_actuals, primary_preds)
p_macro, r_macro, f1_macro, _ = precision_recall_fscore_support(
    primary_actuals, primary_preds, average='macro', zero_division=0
)
p_weighted, r_weighted, f1_weighted, _ = precision_recall_fscore_support(
    primary_actuals, primary_preds, average='weighted', zero_division=0
)

# Multi-label metrics
ml_p_macro, ml_r_macro, ml_f1_macro, _ = precision_recall_fscore_support(
    targets, multilabel_preds, average='macro', zero_division=0
)
ml_p_micro, ml_r_micro, ml_f1_micro, _ = precision_recall_fscore_support(
    targets, multilabel_preds, average='micro', zero_division=0
)

print(f"Successfully evaluated: {successful_images}/{total_images}")
print(f"Primary Accuracy: {primary_acc:.4f} ({primary_acc*100:.2f}%)")
print(f"Primary Macro F1: {f1_macro:.4f}, Weighted F1: {f1_weighted:.4f}")
print(f"Multi-label Macro F1 (th={threshold}): {ml_f1_macro:.4f}, Micro F1: {ml_f1_micro:.4f}")

# Save detailed predictions CSV
results_list = []
for i in range(len(df_test)):
    results_list.append({
        "image_path": df_test.iloc[i]["image_path"],
        "SOPInstanceUID": df_test.iloc[i]["SOPInstanceUID"],
        "target_raw": df_test.iloc[i]["Target"],
        "primary_actual_id": primary_actuals[i],
        "primary_actual_name": BODY_PARTS[primary_actuals[i]],
        "primary_predicted_id": primary_preds[i],
        "primary_predicted_name": BODY_PARTS[primary_preds[i]],
        "confidence": primary_confs[i],
        "correct": primary_actuals[i] == primary_preds[i]
    })
df_results = pd.DataFrame(results_list)
df_results.to_csv(os.path.join(OUT_DIR, "resnet18_test_predictions.csv"), index=False)

# Confusion Matrix
labels_unique = sorted(list(set(primary_actuals) | set(primary_preds)))
label_names = [BODY_PARTS[i] for i in labels_unique]
cm = confusion_matrix(primary_actuals, primary_preds, labels=labels_unique)

df_cm = pd.DataFrame(cm, index=label_names, columns=label_names)
df_cm.to_csv(os.path.join(OUT_DIR, "confusion_matrix.csv"))

plt.figure(figsize=(14, 12))
plt.imshow(cm, interpolation='nearest', cmap=plt.cm.Blues)
plt.title(f"ResNet-18 Body Part Classification Confusion Matrix (Accuracy: {primary_acc*100:.2f}%)")
plt.colorbar()
tick_marks = np.arange(len(label_names))
plt.xticks(tick_marks, label_names, rotation=45, ha='right')
plt.yticks(tick_marks, label_names)

thresh = cm.max() / 2.
for i in range(cm.shape[0]):
    for j in range(cm.shape[1]):
        if cm[i, j] > 0:
            plt.text(j, i, format(cm[i, j], 'd'),
                     ha="center", va="center",
                     color="white" if cm[i, j] > thresh else "black")

plt.ylabel('Actual Class')
plt.xlabel('Predicted Class')
plt.tight_layout()
plt.savefig(os.path.join(OUT_DIR, "confusion_matrix.png"), dpi=300)
plt.close()

# Per class metrics
p_class, r_class, f1_class, support_class = precision_recall_fscore_support(
    primary_actuals, primary_preds, labels=labels_unique, zero_division=0
)
df_per_class = pd.DataFrame({
    "Class_ID": labels_unique,
    "Class_Name": label_names,
    "Precision": p_class,
    "Recall": r_class,
    "F1_Score": f1_class,
    "Support": support_class
})
df_per_class.to_csv(os.path.join(OUT_DIR, "per_class_metrics.csv"), index=False)

# Metrics summary JSON
summary = {
    "model": "ResNet-18",
    "task": "X-ray Body Part Classification",
    "dataset": "UNIFESP X-ray",
    "checkpoint": MODEL_PATH,
    "total_test_images": total_images,
    "successfully_evaluated": successful_images,
    "failed_or_skipped": failed_images,
    "primary_accuracy": float(primary_acc),
    "primary_precision_macro": float(p_macro),
    "primary_recall_macro": float(r_macro),
    "primary_f1_macro": float(f1_macro),
    "primary_precision_weighted": float(p_weighted),
    "primary_recall_weighted": float(r_weighted),
    "primary_f1_weighted": float(f1_weighted),
    "multilabel_threshold": threshold,
    "multilabel_precision_macro": float(ml_p_macro),
    "multilabel_recall_macro": float(ml_r_macro),
    "multilabel_f1_macro": float(ml_f1_macro),
    "multilabel_precision_micro": float(ml_p_micro),
    "multilabel_recall_micro": float(ml_r_micro),
    "multilabel_f1_micro": float(ml_f1_micro)
}
with open(os.path.join(OUT_DIR, "resnet18_metrics.json"), "w") as f:
    json.dump(summary, f, indent=4)

print("ResNet-18 evaluation completed successfully!")
