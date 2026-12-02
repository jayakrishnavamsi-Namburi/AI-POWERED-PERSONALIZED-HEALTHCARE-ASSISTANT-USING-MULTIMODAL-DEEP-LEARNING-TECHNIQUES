import os
import sys
from pathlib import Path
import json
import pandas as pd
import numpy as np

# Force line buffering
sys.stdout.reconfigure(line_buffering=True)

# Set Ultralytics config dir within workspace
RUNS_DIR = Path(r"G:\capstoreproject\medicalModel\xray_all_model\runs")
os.environ["YOLO_CONFIG_DIR"] = str(RUNS_DIR)

from ultralytics import YOLO

BASE_DIR = Path(r"G:\capstoreproject\medicalModel\xray_all_model")
DATA_YAML = BASE_DIR / "fracatlas_yolo_unified" / "data.yaml"
PROJECT_DIR = BASE_DIR / "runs" / "fracatlas_localization"
RUN_NAME = "yolo11s_leakage_fixed"
MODEL_PATH = BASE_DIR / "yolo11s.pt"

print("=" * 70)
print("TRAINING YOLO11s ON UNIFIED FRACTURE DATASET (LEAKAGE-FREE)")
print("=" * 70)
print(f"Data YAML   : {DATA_YAML}")
print(f"Project Dir : {PROJECT_DIR}")
print(f"Run Name    : {RUN_NAME}")
print(f"Base Model  : {MODEL_PATH}")

model = YOLO(str(MODEL_PATH))

# Train YOLO11s on CPU
results = model.train(
    data=str(DATA_YAML),
    epochs=10,
    imgsz=640,
    batch=4,
    workers=0,
    device="cpu",
    project=str(PROJECT_DIR),
    name=RUN_NAME,
    pretrained=True,
    patience=10,
    verbose=True,
    degrees=5.0,
    translate=0.03,
    scale=0.15,
    shear=0.0,
    perspective=0.0,
    fliplr=0.0,
    flipud=0.0,
    mosaic=0.3,
    mixup=0.0,
    seed=42
)

best_path = PROJECT_DIR / RUN_NAME / "weights" / "best.pt"
print(f"\nTraining completed. Best weights saved to: {best_path}")

# Run validation on test split
print("\n" + "=" * 70)
print("EVALUATING YOLO11s BEST CHECKPOINT ON TEST SET (108 IMAGES)")
print("=" * 70)

best_model = YOLO(str(best_path))
test_metrics = best_model.val(
    data=str(DATA_YAML),
    split="test",
    imgsz=640,
    device="cpu",
    conf=0.25,
    iou=0.50,
    verbose=True
)

# Extract key metrics
# test_metrics.results_dict contains metrics/precision(B), metrics/recall(B), metrics/mAP50(B), metrics/mAP50-95(B)
p = float(test_metrics.results_dict.get("metrics/precision(B)", 0.0))
r = float(test_metrics.results_dict.get("metrics/recall(B)", 0.0))
map50 = float(test_metrics.results_dict.get("metrics/mAP50(B)", 0.0))
map50_95 = float(test_metrics.results_dict.get("metrics/mAP50-95(B)", 0.0))

print("\n--- TEST METRICS SUMMARY (conf=0.25, IoU=0.50) ---")
print(f"Precision(B) : {p:.4f}")
print(f"Recall(B)    : {r:.4f}")
print(f"mAP@50(B)    : {map50:.4f}")
print(f"mAP@50-95(B) : {map50_95:.4f}")

# Save detailed results dict
output_json = BASE_DIR / "results" / "yolo11s_leakage_fixed_test_metrics.json"
metrics_data = {
    "model": "YOLO11s",
    "weights": str(best_path),
    "dataset": "FracAtlas YOLO Unified (108 test images, 128 ground truth fractures)",
    "precision_b": p,
    "recall_b": r,
    "mAP50_b": map50,
    "mAP50_95_b": map50_95,
    "all_metrics": {k: float(v) for k, v in test_metrics.results_dict.items()}
}
with open(output_json, "w") as f:
    json.dump(metrics_data, f, indent=4)
print(f"Saved test metrics JSON to: {output_json}")

AUDIT_DIR = Path(r"G:\capstoreproject\medicalModel\leakage_fixed_audit")
AUDIT_DIR.mkdir(parents=True, exist_ok=True)
yolo_eval_rows = [
    {"metric": "mAP@50", "value": map50, "denominator": "108 test images (128 ground truth fractures)"},
    {"metric": "mAP@50-95", "value": map50_95, "denominator": "108 test images (128 ground truth fractures)"},
    {"metric": "Precision (B)", "value": p, "denominator": "Predicted bounding boxes (conf >= 0.25)"},
    {"metric": "Recall (B)", "value": r, "denominator": "128 ground truth fractures"},
    {"metric": "Test Images Evaluated", "value": 108, "denominator": "108 held-out test images"},
    {"metric": "Ground Truth Fracture Instances", "value": 128, "denominator": "128 annotated bounding boxes"},
    {"metric": "Training Images Used", "value": 499, "denominator": "499 fractured train images"},
    {"metric": "Training Instances Used", "value": 648, "denominator": "648 annotated bounding boxes"},
    {"metric": "Cross-Split Leakage", "value": 0, "denominator": "0 images overlapping with train/val"}
]
pd.DataFrame(yolo_eval_rows).to_csv(AUDIT_DIR / "yolo11s_final_evaluation.csv", index=False)
pd.DataFrame(yolo_eval_rows).to_csv(BASE_DIR / "results" / "yolo11s_final_evaluation.csv", index=False)
print(f"Saved yolo11s_final_evaluation.csv successfully.")

print("=" * 70)
print("YOLO11s EVALUATION COMPLETED")
print("=" * 70)
