import os
import sys
import json
from pathlib import Path
import numpy as np
import pandas as pd
from PIL import Image, ImageFile

ImageFile.LOAD_TRUNCATED_IMAGES = True

import torch
import torch.nn as nn
from torchvision import transforms
from torchvision.models import resnet50
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, average_precision_score, confusion_matrix
)
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

sys.stdout.reconfigure(line_buffering=True)

BASE_DIR = Path(r"G:\capstoreproject\medicalModel\xray_all_model")
UNIFIED_DIR = BASE_DIR / "fracatlas_unified"
VAL_CSV = UNIFIED_DIR / "val.csv"
TEST_CSV = UNIFIED_DIR / "test.csv"
MODEL_PATH = BASE_DIR / "models" / "fracture_resnet50_leakage_fixed_best.pth"
RESULTS_DIR = BASE_DIR / "results"
AUDIT_DIR = Path(r"G:\capstoreproject\medicalModel\leakage_fixed_audit")
RESULTS_DIR.mkdir(parents=True, exist_ok=True)
AUDIT_DIR.mkdir(parents=True, exist_ok=True)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("=" * 70)
print("EVALUATING RESNET-50 BEST CHECKPOINT ON HELD-OUT TEST SET")
print("=" * 70)
print(f"Device: {DEVICE}")
print(f"Model: {MODEL_PATH}")

# Transform
eval_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

# Load model
model = resnet50(weights=None)
model.fc = nn.Linear(model.fc.in_features, 1)
checkpoint = torch.load(MODEL_PATH, map_location=DEVICE)
model.load_state_dict(checkpoint["model_state_dict"])
model = model.to(DEVICE)
model.eval()
print(f"Loaded checkpoint saved at Epoch {checkpoint.get('epoch')} (Val F1: {checkpoint.get('metrics', {}).get('f1', 0):.4f})")

def run_inference(csv_path):
    df = pd.read_csv(csv_path)
    all_y = []
    all_probs = []
    all_ids = []
    all_paths = []
    
    with torch.no_grad():
        for idx, row in df.iterrows():
            p = row["image_path"]
            if not os.path.isabs(p):
                p = BASE_DIR / p
            img = Image.open(p).convert("RGB")
            t_img = eval_transform(img).unsqueeze(0).to(DEVICE)
            logit = model(t_img).squeeze()
            prob = float(torch.sigmoid(logit).cpu().numpy())
            
            all_y.append(int(row["fractured"]))
            all_probs.append(prob)
            all_ids.append(row["image_id"])
            all_paths.append(str(p))
            
    return np.array(all_y), np.array(all_probs), all_ids, all_paths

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

# 1. Validation evaluation for threshold optimization
print("\nEvaluating on validation set (609 images) for threshold calibration...")
val_y, val_probs, _, _ = run_inference(VAL_CSV)
thresholds = np.linspace(0.1, 0.9, 17)
best_th = 0.5
best_th_f1 = -1
for th in thresholds:
    m = compute_metrics(val_y, val_probs, threshold=th)
    if m["f1"] > best_th_f1:
        best_th_f1 = m["f1"]
        best_th = float(th)

print(f"Optimal threshold on validation set: {best_th:.2f} (Val F1: {best_th_f1:.4f})")

# 2. Test evaluation
print("\nEvaluating on held-out test set (612 images)...")
test_y, test_probs, test_ids, test_paths = run_inference(TEST_CSV)

m_def = compute_metrics(test_y, test_probs, threshold=0.50)
m_opt = compute_metrics(test_y, test_probs, threshold=best_th)

# Confusion matrices
pred_def = (test_probs >= 0.50).astype(int)
cm_def = confusion_matrix(test_y, pred_def)
tn_def, fp_def, fn_def, tp_def = cm_def.ravel()

pred_opt = (test_probs >= best_th).astype(int)
cm_opt = confusion_matrix(test_y, pred_opt)
tn_opt, fp_opt, fn_opt, tp_opt = cm_opt.ravel()

print("\n" + "=" * 70)
print("TEST RESULTS @ THRESHOLD = 0.50 (DEFAULT)")
print("=" * 70)
print(f"Accuracy       : {m_def['accuracy'] * 100:.2f}% ({tp_def + tn_def} / {len(test_y)})")
print(f"Precision      : {m_def['precision'] * 100:.2f}% ({tp_def} / {tp_def + fp_def})")
print(f"Recall (Sens.) : {m_def['recall'] * 100:.2f}% ({tp_def} / {int(test_y.sum())})")
print(f"Specificity    : {tn_def / (tn_def + fp_def) * 100:.2f}% ({tn_def} / {int((1-test_y).sum())})")
print(f"F1-Score       : {m_def['f1'] * 100:.2f}%")
print(f"ROC-AUC        : {m_def['roc_auc']:.4f}")
print(f"PR-AUC         : {m_def['pr_auc']:.4f}")
print(f"Confusion Matrix: TN={tn_def}, FP={fp_def}, FN={fn_def}, TP={tp_def}")

print("\n" + "=" * 70)
print(f"TEST RESULTS @ OPTIMAL THRESHOLD = {best_th:.2f}")
print("=" * 70)
print(f"Accuracy       : {m_opt['accuracy'] * 100:.2f}% ({tp_opt + tn_opt} / {len(test_y)})")
print(f"Precision      : {m_opt['precision'] * 100:.2f}% ({tp_opt} / {tp_opt + fp_opt})")
print(f"Recall (Sens.) : {m_opt['recall'] * 100:.2f}% ({tp_opt} / {int(test_y.sum())})")
print(f"Specificity    : {tn_opt / (tn_opt + fp_opt) * 100:.2f}% ({tn_opt} / {int((1-test_y).sum())})")
print(f"F1-Score       : {m_opt['f1'] * 100:.2f}%")
print(f"Confusion Matrix: TN={tn_opt}, FP={fp_opt}, FN={fn_opt}, TP={tp_opt}")
print("=" * 70)

# Save test predictions CSV
test_pred_df = pd.DataFrame({
    "image_id": test_ids,
    "image_path": test_paths,
    "ground_truth": test_y,
    "fracture_probability": test_probs,
    "predicted_label_th50": pred_def,
    "predicted_label_opt": pred_opt
})
test_pred_df.to_csv(RESULTS_DIR / "resnet50_leakage_fixed_test_predictions.csv", index=False)
test_pred_df.to_csv(AUDIT_DIR / "resnet50_leakage_fixed_test_predictions.csv", index=False)

# Save metrics JSON
test_summary = {
    "model": "ResNet-50",
    "checkpoint": str(MODEL_PATH),
    "best_epoch": int(checkpoint.get("epoch", 6)),
    "optimal_threshold": float(best_th),
    "test_threshold_0_50": {
        "accuracy": m_def["accuracy"],
        "precision": m_def["precision"],
        "recall": m_def["recall"],
        "specificity": float(tn_def / (tn_def + fp_def)),
        "f1": m_def["f1"],
        "roc_auc": m_def["roc_auc"],
        "pr_auc": m_def["pr_auc"],
        "tn": int(tn_def),
        "fp": int(fp_def),
        "fn": int(fn_def),
        "tp": int(tp_def),
        "total": len(test_y)
    },
    "test_threshold_opt": {
        "threshold": float(best_th),
        "accuracy": m_opt["accuracy"],
        "precision": m_opt["precision"],
        "recall": m_opt["recall"],
        "specificity": float(tn_opt / (tn_opt + fp_opt)),
        "f1": m_opt["f1"],
        "tn": int(tn_opt),
        "fp": int(fp_opt),
        "fn": int(fn_opt),
        "tp": int(tp_opt),
        "total": len(test_y)
    }
}
with open(RESULTS_DIR / "resnet50_leakage_fixed_test_metrics.json", "w") as f:
    json.dump(test_summary, f, indent=4)

# Save resnet50_final_evaluation.csv
eval_rows = [
    {"metric": "Accuracy (Th=0.50)", "value": m_def["accuracy"], "denominator": f"{len(test_y)} total images"},
    {"metric": "Precision (Th=0.50)", "value": m_def["precision"], "denominator": f"{tp_def + fp_def} predicted positive"},
    {"metric": "Recall / Sensitivity (Th=0.50)", "value": m_def["recall"], "denominator": f"{int(test_y.sum())} true fractured"},
    {"metric": "Specificity (Th=0.50)", "value": float(tn_def / (tn_def + fp_def)), "denominator": f"{int((1-test_y).sum())} true normal"},
    {"metric": "F1-Score (Th=0.50)", "value": m_def["f1"], "denominator": f"{len(test_y)} total images"},
    {"metric": "ROC-AUC", "value": m_def["roc_auc"], "denominator": f"{len(test_y)} total images"},
    {"metric": "PR-AUC", "value": m_def["pr_auc"], "denominator": f"{len(test_y)} total images"},
    {"metric": "True Positives (TP)", "value": tp_def, "denominator": f"{int(test_y.sum())} true fractured"},
    {"metric": "True Negatives (TN)", "value": tn_def, "denominator": f"{int((1-test_y).sum())} true normal"},
    {"metric": "False Positives (FP)", "value": fp_def, "denominator": f"{int((1-test_y).sum())} true normal"},
    {"metric": "False Negatives (FN)", "value": fn_def, "denominator": f"{int(test_y.sum())} true fractured"},
    {"metric": f"Accuracy (Th={best_th:.2f})", "value": m_opt["accuracy"], "denominator": f"{len(test_y)} total images"},
    {"metric": f"Precision (Th={best_th:.2f})", "value": m_opt["precision"], "denominator": f"{tp_opt + fp_opt} predicted positive"},
    {"metric": f"Recall (Th={best_th:.2f})", "value": m_opt["recall"], "denominator": f"{int(test_y.sum())} true fractured"},
    {"metric": f"F1-Score (Th={best_th:.2f})", "value": m_opt["f1"], "denominator": f"{len(test_y)} total images"}
]
df_eval = pd.DataFrame(eval_rows)
df_eval.to_csv(AUDIT_DIR / "resnet50_final_evaluation.csv", index=False)
df_eval.to_csv(RESULTS_DIR / "resnet50_final_evaluation.csv", index=False)
print("Saved resnet50_final_evaluation.csv successfully.")

# Confusion matrix plot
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
plt.savefig(RESULTS_DIR / "resnet50_leakage_fixed_confusion_matrix.png", dpi=150)
plt.savefig(AUDIT_DIR / "resnet50_leakage_fixed_confusion_matrix.png", dpi=150)
plt.close()
print("Saved confusion matrix plot successfully.")
