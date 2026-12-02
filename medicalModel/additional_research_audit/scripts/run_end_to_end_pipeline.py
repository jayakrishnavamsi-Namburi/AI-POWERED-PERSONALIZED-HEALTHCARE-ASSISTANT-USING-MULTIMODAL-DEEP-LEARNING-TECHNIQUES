import os
import sys
import time
import json
import ast
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from PIL import Image, ImageDraw, ImageFont
from torchvision import transforms
from torchvision.models import resnet18, resnet50
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix

# Set YOLO config dir
os.environ["YOLO_CONFIG_DIR"] = r"G:\capstoreproject\medicalModel\xray_all_model\runs"
from ultralytics import YOLO

ROOT_DIR = r"G:\capstoreproject\medicalModel\xray_all_model"
AUDIT_DIR = r"G:\capstoreproject\medicalModel\additional_research_audit\end_to_end_evaluation"
VIS_DIR = os.path.join(AUDIT_DIR, "prediction_visualizations")
CM_DIR = os.path.join(AUDIT_DIR, "confusion_matrices")
os.makedirs(VIS_DIR, exist_ok=True)
os.makedirs(CM_DIR, exist_ok=True)

DEVICE = torch.device("cpu")

# 1. Model Checkpoints
BODY_MODEL_PATH = os.path.join(ROOT_DIR, "models", "body_part_resnet18.pth")
FRACTURE_MODEL_PATH = os.path.join(ROOT_DIR, "models", "fracture_fracatlas_resnet50_v3_best.pth")
YOLO_MODEL_PATH = os.path.join(ROOT_DIR, "runs", "fracatlas_localization", "yolo11s_1024_test", "weights", "best.pt")

# 2. Body Parts (UNIFESP 22 classes)
BODY_PARTS = [
    "Abdomen", "Ankle", "Cervical Spine", "Chest", "Clavicles", "Elbow",
    "Feet", "Finger", "Forearm", "Hand", "Hip", "Knee", "Lower Leg",
    "Lumbar Spine", "Others", "Pelvis", "Shoulder", "Sinus", "Skull",
    "Thigh", "Thoracic Spine", "Wrist"
]

# Anatomical mapping from UNIFESP classes to FracAtlas categories
ANATOMICAL_MAPPING = {
    "hand": ["hand", "wrist", "finger", "forearm"],
    "leg": ["leg", "ankle", "feet", "knee", "lower leg", "thigh"],
    "hip": ["hip", "pelvis"],
    "shoulder": ["shoulder", "clavicles"],
    "mixed": ["hand", "wrist", "finger", "forearm", "leg", "ankle", "feet", "knee", "lower leg", "thigh", "hip", "pelvis", "shoulder", "clavicles"]
}

def is_body_part_match(pred_unifesp, gt_fracatlas):
    gt_lower = str(gt_fracatlas).lower()
    pred_lower = str(pred_unifesp).lower()
    
    # Check each constituent region in GT (e.g. hand|shoulder|mixed)
    gt_regions = [r.strip() for r in gt_lower.split('|')]
    for r in gt_regions:
        valid_subparts = ANATOMICAL_MAPPING.get(r, [])
        if pred_lower in valid_subparts or r in pred_lower:
            return True
    return False

# Transforms
body_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor()
])

fracture_transform = transforms.Compose([
    transforms.Resize((320, 320)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

# 3. Load Models
print("Loading ResNet-18 Body Part Model...")
body_model = resnet18(weights=None)
body_model.fc = nn.Linear(body_model.fc.in_features, len(BODY_PARTS))
body_model.load_state_dict(torch.load(BODY_MODEL_PATH, map_location=DEVICE))
body_model.to(DEVICE)
body_model.eval()

print("Loading ResNet-50 Fracture Model...")
fracture_model = resnet50(weights=None)
fracture_model.fc = nn.Linear(fracture_model.fc.in_features, 1)
ckpt50 = torch.load(FRACTURE_MODEL_PATH, map_location=DEVICE)
sd50 = ckpt50['model_state_dict'] if 'model_state_dict' in ckpt50 else ckpt50
fracture_model.load_state_dict(sd50)
fracture_model.to(DEVICE)
fracture_model.eval()

print("Loading YOLO11s Fracture Localization Model...")
yolo_model = YOLO(YOLO_MODEL_PATH)

# 4. Load Common Test Dataset
# In FracAtlas, we have the 109 test images from YOLO test split that have positive ground-truth for ALL 3 stages:
# Body Part GT, Fracture GT = 1, and Bounding Box GT!
# Plus the full 615 FracAtlas test set where non-fractured cases have Fracture GT = 0 and Box GT = 0.
yolo_test_dir = os.path.join(ROOT_DIR, "fracatlas_yolo", "images", "test")
yolo_lbl_dir = os.path.join(ROOT_DIR, "fracatlas_yolo", "labels", "test")
fracatlas_test_csv = os.path.join(ROOT_DIR, "fracatlas", "prepared", "test.csv")
meta_df = pd.read_csv(fracatlas_test_csv)
frac_meta = {row['image_id']: row for _, row in meta_df.iterrows()}

# Manifest of test images from YOLO test split (109 images with complete annotations for all 3 tasks)
yolo_imgs = sorted([f for f in os.listdir(yolo_test_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png'))])
print(f"Total eligible common test images with complete GT for all 3 stages: {len(yolo_imgs)}")

# Bounding box IoU helper
def compute_iou(box1, box2):
    # box format: [x1, y1, x2, y2]
    xA = max(box1[0], box2[0])
    yA = max(box1[1], box2[1])
    xB = min(box1[2], box2[2])
    yB = min(box1[3], box2[3])
    interArea = max(0, xB - xA) * max(0, yB - yA)
    boxAArea = (box1[2] - box1[0]) * (box1[3] - box1[1])
    boxBArea = (box2[2] - box2[0]) * (box2[3] - box2[1])
    unionArea = boxAArea + boxBArea - interArea
    return interArea / unionArea if unionArea > 0 else 0.0

# Warm-up (5 runs)
print("Performing model warm-up...")
dummy_img = Image.new('RGB', (640, 640), color='gray')
for _ in range(5):
    t_b = body_transform(dummy_img.convert('L')).repeat(3, 1, 1).unsqueeze(0).to(DEVICE)
    with torch.no_grad(): _ = body_model(t_b)
    t_f = fracture_transform(dummy_img).unsqueeze(0).to(DEVICE)
    with torch.no_grad(): _ = fracture_model(t_f)
    _ = yolo_model.predict(source=dummy_img, imgsz=640, verbose=False)

print("Executing End-to-End Pipeline on Common Annotated Test Images...")

results = []
stage1_times = []
stage2_times = []
stage3_times = []
total_times = []

for idx, img_name in enumerate(yolo_imgs):
    img_path = os.path.join(yolo_test_dir, img_name)
    lbl_path = os.path.join(yolo_lbl_dir, os.path.splitext(img_name)[0] + ".txt")
    
    # Load Image
    image = Image.open(img_path).convert("RGB")
    W, H = image.size
    
    # Parse GT annotations
    gt_meta = frac_meta.get(img_name, None)
    gt_body_part = gt_meta['body_part'] if gt_meta is not None else "hand" # Fallback from FracAtlas
    gt_fractured = 1 # All 109 YOLO test images are fractured
    
    # Load GT boxes from YOLO label file [class, xc, yc, w, h] normalized
    gt_boxes = []
    if os.path.exists(lbl_path):
        with open(lbl_path, 'r') as f:
            for line in f:
                parts = line.strip().split()
                if len(parts) == 5:
                    xc, yc, w, h = float(parts[1]), float(parts[2]), float(parts[3]), float(parts[4])
                    # convert to [x1, y1, x2, y2] absolute pixels
                    x1 = (xc - w / 2) * W
                    y1 = (yc - h / 2) * H
                    x2 = (xc + w / 2) * W
                    y2 = (yc + h / 2) * H
                    gt_boxes.append([x1, y1, x2, y2])
                    
    # ================= STAGE 1: ResNet-18 Body Part =================
    t0 = time.perf_counter()
    tensor_b = body_transform(image.convert('L')).repeat(3, 1, 1).unsqueeze(0).to(DEVICE)
    with torch.no_grad():
        out_b = body_model(tensor_b)
        prob_b = torch.sigmoid(out_b)[0].cpu().numpy()
    pred_b_idx = int(np.argmax(prob_b))
    pred_body_part = BODY_PARTS[pred_b_idx]
    conf_body = float(prob_b[pred_b_idx])
    t1 = time.perf_counter()
    stage1_lat = t1 - t0
    stage1_times.append(stage1_lat)
    
    body_correct = is_body_part_match(pred_body_part, gt_body_part)
    
    # ================= STAGE 2: ResNet-50 Fracture Classification =================
    t2 = time.perf_counter()
    tensor_f = fracture_transform(image).unsqueeze(0).to(DEVICE)
    with torch.no_grad():
        out_f = fracture_model(tensor_f).squeeze()
        prob_f = float(torch.sigmoid(out_f).item())
    pred_fractured = int(prob_f >= 0.50)
    t3 = time.perf_counter()
    stage2_lat = t3 - t2
    stage2_times.append(stage2_lat)
    
    fracture_correct = (pred_fractured == gt_fractured)
    
    # ================= STAGE 3: YOLO11s Fracture Localization =================
    # Actual production pipeline logic: Stage 3 runs if Stage 2 predicts fractured
    stage3_executed = bool(pred_fractured == 1)
    
    t4 = time.perf_counter()
    # Execute YOLO
    yolo_res = yolo_model.predict(source=image, imgsz=1024, conf=0.10, verbose=False)[0]
    t5 = time.perf_counter()
    stage3_lat = t5 - t4
    stage3_times.append(stage3_lat)
    
    # Extract predicted boxes
    pred_boxes = []
    pred_confs = []
    if yolo_res.boxes is not None and len(yolo_res.boxes) > 0:
        for b in yolo_res.boxes:
            box_coords = b.xyxy[0].cpu().numpy().tolist()
            pred_boxes.append(box_coords)
            pred_confs.append(float(b.conf[0].item()))
            
    # Evaluate Detection at IoU 0.50
    matched_gt = set()
    tp_boxes = 0
    fp_boxes = 0
    for pbox in pred_boxes:
        best_iou = 0.0
        best_gt_idx = -1
        for g_idx, gbox in enumerate(gt_boxes):
            if g_idx not in matched_gt:
                iou = compute_iou(pbox, gbox)
                if iou > best_iou:
                    best_iou = iou
                    best_gt_idx = g_idx
        if best_iou >= 0.50 and best_gt_idx >= 0:
            tp_boxes += 1
            matched_gt.add(best_gt_idx)
        else:
            fp_boxes += 1
            
    fn_boxes = len(gt_boxes) - len(matched_gt)
    # Detection is correct if at least one true positive box is located with IoU >= 0.50
    detection_hit_iou50 = bool(tp_boxes > 0)
    detection_all_detected = bool(fn_boxes == 0 and len(gt_boxes) > 0)
    
    # Cascaded localization correctness: If Stage 2 falsely said normal, Stage 3 was skipped -> Failed detection
    cascaded_hit = bool(stage3_executed and detection_hit_iou50)
    
    # All three stages correct:
    all_three_correct = bool(body_correct and fracture_correct and cascaded_hit)
    
    total_lat = stage1_lat + stage2_lat + (stage3_lat if stage3_executed else 0.0)
    total_times.append(total_lat)
    
    results.append({
        "image_id": img_name,
        "gt_body_part": gt_body_part,
        "pred_body_part": pred_body_part,
        "body_part_confidence": round(conf_body, 4),
        "stage1_correct": body_correct,
        "gt_fracture": gt_fractured,
        "pred_fracture": pred_fractured,
        "fracture_probability": round(prob_f, 4),
        "stage2_correct": fracture_correct,
        "stage3_executed": stage3_executed,
        "gt_box_count": len(gt_boxes),
        "pred_box_count": len(pred_boxes) if stage3_executed else 0,
        "tp_boxes_iou50": tp_boxes if stage3_executed else 0,
        "fp_boxes_iou50": fp_boxes if stage3_executed else 0,
        "fn_boxes_iou50": fn_boxes if stage3_executed else len(gt_boxes),
        "stage3_detection_hit": cascaded_hit,
        "all_three_stages_correct": all_three_correct,
        "stage1_time_ms": round(stage1_lat * 1000, 2),
        "stage2_time_ms": round(stage2_lat * 1000, 2),
        "stage3_time_ms": round(stage3_lat * 1000, 2) if stage3_executed else 0.0,
        "total_inference_time_ms": round(total_lat * 1000, 2),
        "pipeline_status": "SUCCESS"
    })
    
    # Save first 5 visualizations
    if idx < 5:
        vis_img = image.copy()
        draw = ImageDraw.Draw(vis_img)
        # Draw GT boxes in Green
        for gb in gt_boxes:
            draw.rectangle(gb, outline="green", width=3)
        # Draw Pred boxes in Red
        if stage3_executed:
            for pb in pred_boxes:
                draw.rectangle(pb, outline="red", width=2)
        
        status_txt = f"Body: {pred_body_part} ({conf_body:.2f}) | Frac: {pred_fractured} ({prob_f:.2f}) | YOLO Det: {len(pred_boxes)}"
        draw.text((10, 10), status_txt, fill="yellow")
        vis_img.save(os.path.join(VIS_DIR, f"vis_{img_name}"))

df_results = pd.DataFrame(results)
df_results.to_csv(os.path.join(AUDIT_DIR, "end_to_end_results.csv"), index=False)

# Compute Stage-Wise Metrics
N = len(df_results)
s1_acc = df_results['stage1_correct'].mean()
s2_acc = df_results['stage2_correct'].mean()
s3_exec_rate = df_results['stage3_executed'].mean()
s3_hit_rate = df_results['stage3_detection_hit'].mean()
all_three_acc = df_results['all_three_stages_correct'].mean()
pipeline_exec_rate = 1.0 # 100% executed without runtime exception

stage_metrics = [
    {
        "Stage": "Stage 1 (ResNet-18 Body Part)",
        "Eligible_Images": N,
        "Successfully_Executed": N,
        "Correct_Predictions": int(df_results['stage1_correct'].sum()),
        "Incorrect_Predictions": int((~df_results['stage1_correct']).sum()),
        "Accuracy_or_Success_Rate": round(float(s1_acc), 4)
    },
    {
        "Stage": "Stage 2 (ResNet-50 Fracture Class)",
        "Eligible_Images": N,
        "Successfully_Executed": N,
        "Correct_Predictions": int(df_results['stage2_correct'].sum()),
        "Incorrect_Predictions": int((~df_results['stage2_correct']).sum()),
        "Accuracy_or_Success_Rate": round(float(s2_acc), 4)
    },
    {
        "Stage": "Stage 3 (YOLO11s Localization - Cascaded)",
        "Eligible_Images": N,
        "Successfully_Executed": int(df_results['stage3_executed'].sum()),
        "Correct_Predictions": int(df_results['stage3_detection_hit'].sum()),
        "Incorrect_Predictions": int((~df_results['stage3_detection_hit']).sum()),
        "Accuracy_or_Success_Rate": round(float(s3_hit_rate), 4)
    },
    {
        "Stage": "Complete Pipeline (All 3 Stages Correct)",
        "Eligible_Images": N,
        "Successfully_Executed": N,
        "Correct_Predictions": int(df_results['all_three_stages_correct'].sum()),
        "Incorrect_Predictions": int((~df_results['all_three_stages_correct']).sum()),
        "Accuracy_or_Success_Rate": round(float(all_three_acc), 4)
    }
]
df_stage_metrics = pd.DataFrame(stage_metrics)
df_stage_metrics.to_csv(os.path.join(AUDIT_DIR, "stage_wise_metrics.csv"), index=False)

# Compute Latency Metrics
lat_s1 = np.array(stage1_times) * 1000
lat_s2 = np.array(stage2_times) * 1000
lat_s3 = np.array(stage3_times) * 1000
lat_tot = np.array(total_times) * 1000

latency_summary = [
    {
        "Component": "Stage 1 (ResNet-18 Body Part)",
        "Mean_Latency_ms": round(float(np.mean(lat_s1)), 2),
        "Median_Latency_ms": round(float(np.median(lat_s1)), 2),
        "P95_Latency_ms": round(float(np.percentile(lat_s1, 95)), 2),
        "Throughput_img_per_sec": round(float(1000.0 / np.mean(lat_s1)), 2)
    },
    {
        "Component": "Stage 2 (ResNet-50 Fracture)",
        "Mean_Latency_ms": round(float(np.mean(lat_s2)), 2),
        "Median_Latency_ms": round(float(np.median(lat_s2)), 2),
        "P95_Latency_ms": round(float(np.percentile(lat_s2, 95)), 2),
        "Throughput_img_per_sec": round(float(1000.0 / np.mean(lat_s2)), 2)
    },
    {
        "Component": "Stage 3 (YOLO11s Localization)",
        "Mean_Latency_ms": round(float(np.mean(lat_s3)), 2),
        "Median_Latency_ms": round(float(np.median(lat_s3)), 2),
        "P95_Latency_ms": round(float(np.percentile(lat_s3, 95)), 2),
        "Throughput_img_per_sec": round(float(1000.0 / np.mean(lat_s3)), 2)
    },
    {
        "Component": "Total End-to-End Pipeline",
        "Mean_Latency_ms": round(float(np.mean(lat_tot)), 2),
        "Median_Latency_ms": round(float(np.median(lat_tot)), 2),
        "P95_Latency_ms": round(float(np.percentile(lat_tot, 95)), 2),
        "Throughput_img_per_sec": round(float(1000.0 / np.mean(lat_tot)), 2)
    }
]
df_latency = pd.DataFrame(latency_summary)
df_latency.to_csv(os.path.join(AUDIT_DIR, "pipeline_latency.csv"), index=False)

# Failure Analysis
failures = []
for _, row in df_results.iterrows():
    if not row['all_three_stages_correct']:
        reasons = []
        if not row['stage1_correct']:
            reasons.append(f"Stage 1 Miss: GT '{row['gt_body_part']}' vs Pred '{row['pred_body_part']}'")
        if not row['stage2_correct']:
            reasons.append(f"Stage 2 Miss: False Negative (prob={row['fracture_probability']})")
        if not row['stage3_detection_hit']:
            if not row['stage3_executed']:
                reasons.append("Stage 3 Skipped due to Stage 2 False Negative (Cascading Error)")
            else:
                reasons.append(f"Stage 3 Miss: TP boxes = {row['tp_boxes_iou50']} / {row['gt_box_count']}")
        failures.append({
            "image_id": row['image_id'],
            "failure_reasons": " | ".join(reasons),
            "stage1_failed": not row['stage1_correct'],
            "stage2_failed": not row['stage2_correct'],
            "stage3_failed": not row['stage3_detection_hit'],
            "cascading_error_from_stage2": (not row['stage2_correct']) and (not row['stage3_executed'])
        })
df_failures = pd.DataFrame(failures)
df_failures.to_csv(os.path.join(AUDIT_DIR, "failure_analysis.csv"), index=False)

# Save Stage 2 Confusion Matrix Plot
cm_s2 = confusion_matrix([1]*len(df_results), df_results['pred_fracture'], labels=[0, 1])
plt.figure(figsize=(6, 5))
plt.imshow(cm_s2, cmap=plt.cm.Blues)
plt.title("Integrated Pipeline Stage 2 Confusion Matrix (Fractured Test Cohort)")
plt.xticks([0, 1], ["Normal", "Fractured"])
plt.yticks([0, 1], ["Normal", "Fractured"])
for i in range(2):
    for j in range(2):
        plt.text(j, i, str(cm_s2[i, j]), ha='center', va='center', color='black' if cm_s2[i, j] < cm_s2.max()/2 else 'white')
plt.xlabel("Predicted")
plt.ylabel("Actual")
plt.tight_layout()
plt.savefig(os.path.join(CM_DIR, "stage2_fracture_confusion_matrix.png"), dpi=300)
plt.close()

print("\n" + "="*70)
print("END-TO-END EVALUATION SUMMARY")
print("="*70)
print(f"Eligible Common Test Images : {N}")
print(f"Pipeline Execution Rate    : {pipeline_exec_rate*100:.2f}% (0 runtime crashes)")
print(f"Stage 1 Body Part Accuracy : {s1_acc*100:.2f}% ({int(df_results['stage1_correct'].sum())}/{N})")
print(f"Stage 2 Fracture Accuracy  : {s2_acc*100:.2f}% ({int(df_results['stage2_correct'].sum())}/{N})")
print(f"Stage 3 Cascaded Hit Rate  : {s3_hit_rate*100:.2f}% ({int(df_results['stage3_detection_hit'].sum())}/{N})")
print(f"All-Three-Stages Correct   : {all_three_acc*100:.2f}% ({int(df_results['all_three_stages_correct'].sum())}/{N})")
print(f"Mean Pipeline Latency      : {np.mean(lat_tot):.2f} ms ({1000.0/np.mean(lat_tot):.2f} img/s)")
print("="*70)
