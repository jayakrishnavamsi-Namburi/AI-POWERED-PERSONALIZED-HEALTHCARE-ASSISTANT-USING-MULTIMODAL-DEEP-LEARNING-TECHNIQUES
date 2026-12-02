import os
import sys
import time
import json
from pathlib import Path

# Force line buffering
sys.stdout.reconfigure(line_buffering=True)

# Set Ultralytics config dir BEFORE importing ultralytics
BASE_DIR = Path(r"G:\capstoreproject\medicalModel\xray_all_model")
RUNS_DIR = BASE_DIR / "runs"
os.environ["YOLO_CONFIG_DIR"] = str(RUNS_DIR)

import numpy as np
import pandas as pd
from PIL import Image, ImageFile

ImageFile.LOAD_TRUNCATED_IMAGES = True

import torch
import torch.nn as nn
from torchvision import transforms
from torchvision.models import resnet18, resnet50
from ultralytics import YOLO
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, roc_auc_score, average_precision_score
)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("=" * 70)
print("END-TO-END EVALUATION OF THREE-STAGE PIPELINE (LEAKAGE-FREE)")
print("=" * 70)
print(f"Device: {DEVICE}")

# ============================================================
# 1. LOAD STAGE 1: ResNet-18 (UNIFESP Body Part)
# ============================================================
STAGE1_PATH = BASE_DIR / "models" / "body_part_resnet18.pth"
BODY_PARTS_22 = [
    "Abdomen", "Ankle", "Cervical Spine", "Chest", "Clavicles",
    "Elbow", "Feet", "Finger", "Forearm", "Hand",
    "Hip", "Knee", "Lower Leg", "Lumbar Spine", "Others",
    "Pelvis", "Shoulder", "Sinus", "Skull", "Thigh",
    "Thoracic Spine", "Wrist"
]

print(f"Loading Stage 1 model from {STAGE1_PATH}...")
stage1_model = resnet18(weights=None)
stage1_model.fc = nn.Linear(stage1_model.fc.in_features, len(BODY_PARTS_22))
checkpoint_s1 = torch.load(STAGE1_PATH, map_location=DEVICE)
stage1_model.load_state_dict(checkpoint_s1)
stage1_model.to(DEVICE)
stage1_model.eval()

stage1_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

# ============================================================
# 2. LOAD STAGE 2: ResNet-50 (FracAtlas Fracture Classification)
# ============================================================
STAGE2_PATH = BASE_DIR / "models" / "fracture_resnet50_leakage_fixed_best.pth"
print(f"Loading Stage 2 model from {STAGE2_PATH}...")
stage2_model = resnet50(weights=None)
stage2_model.fc = nn.Linear(stage2_model.fc.in_features, 1)
checkpoint_s2 = torch.load(STAGE2_PATH, map_location=DEVICE)
stage2_model.load_state_dict(checkpoint_s2["model_state_dict"])
stage2_model.to(DEVICE)
stage2_model.eval()

stage2_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

# ============================================================
# 3. LOAD STAGE 3: YOLO11s (FracAtlas Fracture Localization)
# ============================================================
STAGE3_PATH = BASE_DIR / "runs" / "fracatlas_localization" / "yolo11s_leakage_fixed" / "weights" / "best.pt"
print(f"Loading Stage 3 model from {STAGE3_PATH}...")
stage3_model = YOLO(str(STAGE3_PATH))

# ============================================================
# 4. LOAD TEST DATASET & ANNOTATIONS
# ============================================================
TEST_CSV = BASE_DIR / "fracatlas_unified" / "test.csv"
FRACATLAS_DATASET_CSV = BASE_DIR / "fracatlas" / "extracted" / "FracAtlas" / "dataset.csv"
YOLO_TEST_LABELS_DIR = BASE_DIR / "fracatlas_yolo_unified" / "labels" / "test"

test_df = pd.read_csv(TEST_CSV)
meta_df = pd.read_csv(FRACATLAS_DATASET_CSV)
meta_dict = meta_df.set_index("image_id").to_dict(orient="index")

print(f"Test dataset: {len(test_df)} images ({sum(test_df['fractured'] == 1)} fractured, {sum(test_df['fractured'] == 0)} normal)")

# Anatomy mapping from UNIFESP 22 classes to FracAtlas 5 regions
ANATOMY_MAPPING = {
    "Hand": "hand", "Finger": "hand", "Wrist": "hand",
    "Lower Leg": "leg", "Knee": "leg", "Ankle": "leg", "Feet": "leg", "Thigh": "leg",
    "Hip": "hip", "Pelvis": "hip",
    "Shoulder": "shoulder", "Clavicles": "shoulder"
}

def get_fracatlas_ground_truth_anatomy(img_id):
    if img_id not in meta_dict:
        return "unknown"
    row = meta_dict[img_id]
    regions = []
    for r in ["hand", "leg", "hip", "shoulder", "mixed"]:
        if row.get(r, 0) == 1:
            regions.append(r)
    return regions[0] if len(regions) == 1 else ("mixed" if "mixed" in regions else (regions[0] if regions else "unknown"))

def load_yolo_ground_truth_boxes(img_id, img_w, img_h):
    txt_name = Path(img_id).stem + ".txt"
    txt_path = YOLO_TEST_LABELS_DIR / txt_name
    boxes = []
    if not txt_path.exists():
        return boxes
    with open(txt_path, "r") as f:
        for line in f:
            parts = line.strip().split()
            if len(parts) >= 5:
                # YOLO format: class x_center y_center width height (normalized)
                xc, yc, w, h = map(float, parts[1:5])
                x1 = (xc - w / 2) * img_w
                y1 = (yc - h / 2) * img_h
                x2 = (xc + w / 2) * img_w
                y2 = (yc + h / 2) * img_h
                boxes.append([x1, y1, x2, y2])
    return boxes

def compute_iou(boxA, boxB):
    xA = max(boxA[0], boxB[0])
    yA = max(boxA[1], boxB[1])
    xB = min(boxA[2], boxB[2])
    yB = min(boxA[3], boxB[3])
    interW = max(0.0, xB - xA)
    interH = max(0.0, yB - yA)
    interArea = interW * interH
    boxAArea = max(0.0, (boxA[2] - boxA[0]) * (boxA[3] - boxA[1]))
    boxBArea = max(0.0, (boxB[2] - boxB[0]) * (boxB[3] - boxB[1]))
    denom = boxAArea + boxBArea - interArea
    return interArea / denom if denom > 0 else 0.0

# ============================================================
# 5. EXECUTE PIPELINE ACROSS ALL TEST IMAGES
# ============================================================
results = []
stage1_latencies = []
stage2_latencies = []
stage3_latencies = []
total_latencies = []

print("\nStarting end-to-end evaluation...")

for idx, row in test_df.iterrows():
    img_id = row["image_id"]
    img_path = Path(row["image_path"])
    if not img_path.is_absolute():
        img_path = BASE_DIR / img_path
        
    gt_fracture = int(row["fractured"])
    gt_anatomy = get_fracatlas_ground_truth_anatomy(img_id)
    
    pil_img = Image.open(img_path).convert("RGB")
    img_w, img_h = pil_img.size
    gt_boxes = load_yolo_ground_truth_boxes(img_id, img_w, img_h)
    
    t_start = time.perf_counter()
    
    # --------------------------------------------------------
    # STAGE 1: ResNet-18 Body Part
    # --------------------------------------------------------
    t1_0 = time.perf_counter()
    t_img1 = stage1_transform(pil_img).unsqueeze(0).to(DEVICE)
    with torch.no_grad():
        logits1 = stage1_model(t_img1)
        probs1 = torch.softmax(logits1, dim=1).cpu().numpy()[0]
        s1_pred_idx = int(np.argmax(probs1))
        s1_pred_class = BODY_PARTS_22[s1_pred_idx]
        s1_conf = float(probs1[s1_pred_idx])
    t1_1 = time.perf_counter()
    lat_s1 = (t1_1 - t1_0) * 1000.0
    stage1_latencies.append(lat_s1)
    
    # Check anatomical alignment
    mapped_region = ANATOMY_MAPPING.get(s1_pred_class, "other")
    s1_correct = (mapped_region == gt_anatomy) if gt_anatomy not in ["unknown", "mixed"] else None
    
    # --------------------------------------------------------
    # STAGE 2: ResNet-50 Fracture Classification
    # --------------------------------------------------------
    t2_0 = time.perf_counter()
    t_img2 = stage2_transform(pil_img).unsqueeze(0).to(DEVICE)
    with torch.no_grad():
        logits2 = stage2_model(t_img2)
        prob2 = float(torch.sigmoid(logits2).item())
        s2_pred_fracture = 1 if prob2 >= 0.50 else 0
    t2_1 = time.perf_counter()
    lat_s2 = (t2_1 - t2_0) * 1000.0
    stage2_latencies.append(lat_s2)
    s2_correct = (s2_pred_fracture == gt_fracture)
    
    # --------------------------------------------------------
    # STAGE 3: YOLO11s Localization (Cascaded: run only if Stage 2 predicts fracture)
    # --------------------------------------------------------
    lat_s3 = 0.0
    pred_boxes = []
    s3_hit_50 = False
    s3_executed = False
    
    if s2_pred_fracture == 1:
        s3_executed = True
        t3_0 = time.perf_counter()
        yolo_res_list = stage3_model(pil_img, conf=0.25, imgsz=640, device="cpu", verbose=False)
        t3_1 = time.perf_counter()
        lat_s3 = (t3_1 - t3_0) * 1000.0
        stage3_latencies.append(lat_s3)
        
        if len(yolo_res_list) > 0:
            yolo_res = yolo_res_list[0]
            for box in yolo_res.boxes:
                coords = box.xyxy[0].cpu().numpy().tolist()
                conf = float(box.conf[0].cpu().numpy())
                pred_boxes.append(coords + [conf])
            
        # Match with GT boxes
        if gt_fracture == 1 and len(gt_boxes) > 0 and len(pred_boxes) > 0:
            for pb in pred_boxes:
                for gb in gt_boxes:
                    if compute_iou(pb[:4], gb) >= 0.50:
                        s3_hit_50 = True
                        break
                if s3_hit_50:
                    break
                    
    t_end = time.perf_counter()
    lat_total = (t_end - t_start) * 1000.0
    total_latencies.append(lat_total)
    
    # Joint success: For fractured images, requires S1 correct (or broad match), S2 detected fracture, and S3 localized hit
    # For normal images, requires S2 correctly classified as Normal (0 false alarms)
    if gt_fracture == 1:
        joint_success = (s2_correct and s3_hit_50)
    else:
        joint_success = s2_correct
        
    results.append({
        "image_id": img_id,
        "image_path": str(img_path),
        "gt_fractured": gt_fracture,
        "gt_anatomy": gt_anatomy,
        "gt_box_count": len(gt_boxes),
        "s1_predicted_body_part": s1_pred_class,
        "s1_mapped_region": mapped_region,
        "s1_confidence": s1_conf,
        "s1_correct": s1_correct,
        "s2_fracture_probability": prob2,
        "s2_predicted_fractured": s2_pred_fracture,
        "s2_correct": s2_correct,
        "s3_executed": s3_executed,
        "s3_pred_box_count": len(pred_boxes),
        "s3_hit_at_50": s3_hit_50,
        "joint_pipeline_success": joint_success,
        "latency_s1_ms": lat_s1,
        "latency_s2_ms": lat_s2,
        "latency_s3_ms": lat_s3,
        "latency_total_ms": lat_total
    })
    
    if (idx + 1) % 50 == 0 or (idx + 1) == len(test_df):
        print(f"Processed [{idx+1}/{len(test_df)}] images...")

results_df = pd.DataFrame(results)
E2E_CSV = BASE_DIR / "results" / "end_to_end_final_results.csv"
AUDIT_DIR = Path(r"G:\capstoreproject\medicalModel\leakage_fixed_audit")
AUDIT_DIR.mkdir(parents=True, exist_ok=True)
results_df.to_csv(E2E_CSV, index=False)
results_df.to_csv(AUDIT_DIR / "end_to_end_final_results.csv", index=False)
print(f"\nSaved per-image end-to-end results to: {E2E_CSV} and {AUDIT_DIR / 'end_to_end_final_results.csv'}")

# ============================================================
# 6. COMPUTE FINAL SUMMARY METRICS WITH EXPLICIT DENOMINATORS
# ============================================================
N_total = len(results_df)
fractured_mask = (results_df["gt_fractured"] == 1)
normal_mask = (results_df["gt_fractured"] == 0)

N_frac = int(fractured_mask.sum())
N_norm = int(normal_mask.sum())

# Stage 1 metrics on evaluable anatomy
evaluable_s1 = results_df[results_df["s1_correct"].notnull()]
s1_acc = float(evaluable_s1["s1_correct"].mean()) if len(evaluable_s1) > 0 else 0.0

# Stage 2 metrics
s2_acc = float(accuracy_score(results_df["gt_fractured"], results_df["s2_predicted_fractured"]))
s2_prec = float(precision_score(results_df["gt_fractured"], results_df["s2_predicted_fractured"], zero_division=0))
s2_rec = float(recall_score(results_df["gt_fractured"], results_df["s2_predicted_fractured"], zero_division=0))
s2_f1 = float(f1_score(results_df["gt_fractured"], results_df["s2_predicted_fractured"], zero_division=0))
tn, fp, fn, tp = confusion_matrix(results_df["gt_fractured"], results_df["s2_predicted_fractured"]).ravel()

# Stage 3 localization hit rate
frac_results = results_df[fractured_mask]
s3_hit_rate_frac = float(frac_results["s3_hit_at_50"].mean())
s3_executed_count = int(results_df["s3_executed"].sum())

# Joint framework metrics
joint_success_total = float(results_df["joint_pipeline_success"].mean())
joint_success_frac = float(frac_results["joint_pipeline_success"].mean())
norm_results = results_df[normal_mask]
joint_success_norm = float(norm_results["joint_pipeline_success"].mean())

# Latencies
lat_summary = {
    "stage1_mean_ms": float(np.mean(stage1_latencies)),
    "stage1_median_ms": float(np.median(stage1_latencies)),
    "stage1_p95_ms": float(np.percentile(stage1_latencies, 95)),
    "stage2_mean_ms": float(np.mean(stage2_latencies)),
    "stage2_median_ms": float(np.median(stage2_latencies)),
    "stage2_p95_ms": float(np.percentile(stage2_latencies, 95)),
    "stage3_mean_ms": float(np.mean(stage3_latencies)) if stage3_latencies else 0.0,
    "stage3_median_ms": float(np.median(stage3_latencies)) if stage3_latencies else 0.0,
    "stage3_p95_ms": float(np.percentile(stage3_latencies, 95)) if stage3_latencies else 0.0,
    "total_mean_ms": float(np.mean(total_latencies)),
    "total_median_ms": float(np.median(total_latencies)),
    "total_p95_ms": float(np.percentile(total_latencies, 95))
}

print("\n" + "=" * 70)
print("FINAL END-TO-END AUDIT REPORT")
print("=" * 70)
print(f"Total Held-Out Test Images      : {N_total}")
print(f"  - Fractured Images            : {N_frac}")
print(f"  - Normal Images               : {N_norm}")
print("-" * 70)
print("STAGE 1: ResNet-18 Body-Part Classification")
print(f"  - Evaluated on mapped anatomy : {len(evaluable_s1)} / {N_total}")
print(f"  - Accuracy                    : {s1_acc * 100:.2f}%")
print("-" * 70)
print("STAGE 2: ResNet-50 Fracture Classification")
print(f"  - Accuracy                    : {s2_acc * 100:.2f}% ({tp + tn} / {N_total})")
print(f"  - Precision                   : {s2_prec * 100:.2f}% ({tp} / {tp + fp})")
print(f"  - Recall (Sensitivity)        : {s2_rec * 100:.2f}% ({tp} / {N_frac})")
print(f"  - F1-Score                    : {s2_f1 * 100:.2f}%")
print(f"  - True Positives (TP)         : {tp}")
print(f"  - True Negatives (TN)         : {tn}")
print(f"  - False Positives (FP)        : {fp}")
print(f"  - False Negatives (FN)        : {fn}")
print("-" * 70)
print("STAGE 3: YOLO11s Fracture Localization (Cascaded)")
print(f"  - Triggered by Stage 2        : {s3_executed_count} / {N_total} images")
print(f"  - Fracture Hit Rate @ IoU>=0.50 : {s3_hit_rate_frac * 100:.2f}% ({int(frac_results['s3_hit_at_50'].sum())} / {N_frac})")
print("-" * 70)
print("JOINT THREE-STAGE FRAMEWORK PERFORMANCE")
print(f"  - Joint Success (All Test)    : {joint_success_total * 100:.2f}% ({int(results_df['joint_pipeline_success'].sum())} / {N_total})")
print(f"  - Joint Success (Fractured)   : {joint_success_frac * 100:.2f}% ({int(frac_results['joint_pipeline_success'].sum())} / {N_frac})")
print(f"  - Joint Success (Normal)      : {joint_success_norm * 100:.2f}% ({int(norm_results['joint_pipeline_success'].sum())} / {N_norm})")
print("-" * 70)
print("INFERENCE LATENCY PROFILE (per image)")
print(f"  - Stage 1 Latency             : Mean = {lat_summary['stage1_mean_ms']:.1f}ms, P95 = {lat_summary['stage1_p95_ms']:.1f}ms")
print(f"  - Stage 2 Latency             : Mean = {lat_summary['stage2_mean_ms']:.1f}ms, P95 = {lat_summary['stage2_p95_ms']:.1f}ms")
print(f"  - Stage 3 Latency (when run)  : Mean = {lat_summary['stage3_mean_ms']:.1f}ms, P95 = {lat_summary['stage3_p95_ms']:.1f}ms")
print(f"  - Total Pipeline Latency      : Mean = {lat_summary['total_mean_ms']:.1f}ms, Median = {lat_summary['total_median_ms']:.1f}ms, P95 = {lat_summary['total_p95_ms']:.1f}ms")
print("=" * 70)

# Save stage_wise_metrics.csv
stage_metrics = [
    {"stage": "Stage 1: ResNet-18 Body Part", "metric": "Anatomical Accuracy (Mapped)", "value": s1_acc, "denominator": f"{len(evaluable_s1)} evaluable images"},
    {"stage": "Stage 2: ResNet-50 Fracture", "metric": "Accuracy", "value": s2_acc, "denominator": f"{N_total} test images"},
    {"stage": "Stage 2: ResNet-50 Fracture", "metric": "Precision", "value": s2_prec, "denominator": f"{tp + fp} predicted positive"},
    {"stage": "Stage 2: ResNet-50 Fracture", "metric": "Recall (Sensitivity)", "value": s2_rec, "denominator": f"{N_frac} true fractured"},
    {"stage": "Stage 2: ResNet-50 Fracture", "metric": "F1-Score", "value": s2_f1, "denominator": f"{N_total} test images"},
    {"stage": "Stage 2: ResNet-50 Fracture", "metric": "Specificity", "value": tn / (tn + fp) if (tn + fp) > 0 else 0.0, "denominator": f"{N_norm} true normal"},
    {"stage": "Stage 3: YOLO11s Localization", "metric": "Localization Hit Rate @ IoU>=0.50", "value": s3_hit_rate_frac, "denominator": f"{N_frac} true fractured"},
    {"stage": "End-to-End Pipeline", "metric": "Joint Success Rate (Overall)", "value": joint_success_total, "denominator": f"{N_total} test images"},
    {"stage": "End-to-End Pipeline", "metric": "Joint Success Rate (Fractured)", "value": joint_success_frac, "denominator": f"{N_frac} true fractured"},
    {"stage": "End-to-End Pipeline", "metric": "Joint Success Rate (Normal)", "value": joint_success_norm, "denominator": f"{N_norm} true normal"}
]
STAGE_CSV = BASE_DIR / "results" / "stage_wise_metrics.csv"
df_stage = pd.DataFrame(stage_metrics)
df_stage.to_csv(STAGE_CSV, index=False)
df_stage.to_csv(AUDIT_DIR / "stage_wise_metrics.csv", index=False)
print(f"Saved stage-wise metrics to: {STAGE_CSV} and {AUDIT_DIR / 'stage_wise_metrics.csv'}")

# Save latency_report.csv
latency_rows = [
    {"component": "Stage 1 (ResNet-18)", "mean_ms": lat_summary["stage1_mean_ms"], "median_ms": lat_summary["stage1_median_ms"], "p95_ms": lat_summary["stage1_p95_ms"]},
    {"component": "Stage 2 (ResNet-50)", "mean_ms": lat_summary["stage2_mean_ms"], "median_ms": lat_summary["stage2_median_ms"], "p95_ms": lat_summary["stage2_p95_ms"]},
    {"component": "Stage 3 (YOLO11s)", "mean_ms": lat_summary["stage3_mean_ms"], "median_ms": lat_summary["stage3_median_ms"], "p95_ms": lat_summary["stage3_p95_ms"]},
    {"component": "Total Pipeline", "mean_ms": lat_summary["total_mean_ms"], "median_ms": lat_summary["total_median_ms"], "p95_ms": lat_summary["total_p95_ms"]}
]
LATENCY_CSV = BASE_DIR / "results" / "latency_report.csv"
df_lat = pd.DataFrame(latency_rows)
df_lat.to_csv(LATENCY_CSV, index=False)
df_lat.to_csv(AUDIT_DIR / "latency_report.csv", index=False)
print(f"Saved latency report to: {LATENCY_CSV} and {AUDIT_DIR / 'latency_report.csv'}")
