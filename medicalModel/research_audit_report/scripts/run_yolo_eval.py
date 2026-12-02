import os
import sys
sys.stdout.reconfigure(line_buffering=True)
import json
import shutil
import glob
import numpy as np
import pandas as pd

# Set config dir for Ultralytics
os.environ["YOLO_CONFIG_DIR"] = r"G:\capstoreproject\medicalModel\xray_all_model\runs"

from ultralytics import YOLO

ROOT_DIR = os.path.abspath(os.path.dirname(__file__))
OUT_DIR = os.path.join(ROOT_DIR, "research_audit_report", "yolo_evaluation")
os.makedirs(OUT_DIR, exist_ok=True)

MODEL_PATH = r"G:\capstoreproject\medicalModel\xray_all_model\runs\fracatlas_localization\yolo11s_1024_test\weights\best.pt"
DATA_YAML = r"G:\capstoreproject\medicalModel\xray_all_model\fracatlas_yolo\data.yaml"

print("=" * 70)
print("EXECUTING YOLO11s TEST EVALUATION")
print("=" * 70)
print(f"Model: {MODEL_PATH}")
print(f"Data YAML: {DATA_YAML}")

# Verify ground truth test dataset
test_img_dir = r"G:\capstoreproject\medicalModel\xray_all_model\fracatlas_yolo\images\test"
test_lbl_dir = r"G:\capstoreproject\medicalModel\xray_all_model\fracatlas_yolo\labels\test"

test_imgs = [f for f in os.listdir(test_img_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
test_lbls = [f for f in os.listdir(test_lbl_dir) if f.lower().endswith('.txt')]

total_gt_instances = 0
for lf in test_lbls:
    with open(os.path.join(test_lbl_dir, lf)) as f:
        total_gt_instances += len([l for l in f if l.strip()])

print(f"Verified Test Images: {len(test_imgs)}")
print(f"Verified Ground-Truth Instances: {total_gt_instances}")

model = YOLO(MODEL_PATH)
print("Model variant info:")
print(f"Model task: {model.task}")
print(f"Model names: {model.names}")

# Run official evaluation on test split
metrics = model.val(
    data=DATA_YAML,
    split="test",
    imgsz=1024,
    device="cpu",
    verbose=True,
    plots=True,
    project=OUT_DIR,
    name="val_run",
    exist_ok=True
)

precision = float(metrics.box.mp)
recall = float(metrics.box.mr)
map50 = float(metrics.box.map50)
map50_95 = float(metrics.box.map)

print("\nOfficial Ultralytics Test Metrics:")
print(f"Precision: {precision:.4f} ({precision*100:.2f}%)")
print(f"Recall:    {recall:.4f} ({recall*100:.2f}%)")
print(f"mAP@0.50:  {map50:.4f} ({map50*100:.2f}%)")
print(f"mAP@0.50:0.95: {map50_95:.4f} ({map50_95*100:.2f}%)")

# Run batch predictions to count total predicted instances
results = model.predict(
    source=test_img_dir,
    imgsz=1024,
    device="cpu",
    conf=0.25,
    save=False,
    verbose=False
)

total_pred_instances = 0
pred_records = []
for res in results:
    img_name = os.path.basename(res.path)
    n_boxes = len(res.boxes)
    total_pred_instances += n_boxes
    confs = res.boxes.conf.cpu().numpy().tolist() if n_boxes > 0 else []
    pred_records.append({
        "image_name": img_name,
        "predicted_boxes_count": n_boxes,
        "confidences": str(confs)
    })

print(f"Total Predicted Instances at conf 0.25: {total_pred_instances}")

df_preds = pd.DataFrame(pred_records)
df_preds.to_csv(os.path.join(OUT_DIR, "yolo_test_predictions_summary.csv"), index=False)

# Copy generated plots from val_run directly into OUT_DIR
val_run_dir = os.path.join(OUT_DIR, "val_run")
if os.path.exists(val_run_dir):
    for f in os.listdir(val_run_dir):
        fp = os.path.join(val_run_dir, f)
        if os.path.isfile(fp):
            shutil.copy2(fp, os.path.join(OUT_DIR, f))

# Summary JSON
summary = {
    "model": "YOLO11s",
    "checkpoint": MODEL_PATH,
    "task": "Fracture Detection (Bounding Box Localization)",
    "dataset": "FracAtlas YOLO",
    "data_yaml": DATA_YAML,
    "input_image_size": 1024,
    "total_test_images": len(test_imgs),
    "total_ground_truth_instances": total_gt_instances,
    "total_predicted_instances_conf025": total_pred_instances,
    "precision": precision,
    "recall": recall,
    "map50": map50,
    "map50_95": map50_95,
    "val_run_dir": val_run_dir
}

with open(os.path.join(OUT_DIR, "yolo_metrics.json"), "w") as f:
    json.dump(summary, f, indent=4)

print("YOLO11s evaluation completed successfully!")
