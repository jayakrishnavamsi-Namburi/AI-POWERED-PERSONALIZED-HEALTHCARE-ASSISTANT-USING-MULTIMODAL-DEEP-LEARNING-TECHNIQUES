# Comprehensive Technical Audit Report: Deep Learning Models for X-ray Body Part and Fracture Analysis

**Auditor:** Senior Deep Learning Researcher & Technical Audit Lead  
**Audit Date:** November 24, 2026  
**Workspace:** `G:\capstoreproject\medicalModel\xray_all_model`  
**Artifacts Folder:** `research_audit_report/`  

---

## Executive Summary

A rigorous, end-to-end technical audit was conducted on the complete research project codebase comprising three deep learning models:
1. **ResNet-18:** Multi-class X-ray body part classification (UNIFESP Dataset).
2. **ResNet-50:** Binary fracture classification (FracAtlas Dataset).
3. **YOLO11s:** Fracture detection and bounding box localization (FracAtlas YOLO Dataset).

All model architectures, training configurations, raw datasets, annotations, and checkpoints were forensically inspected and **live executed on test data**. All metrics and counts reported below are derived from verified codebase records and reproduced experimental executions.

### Key Audit Findings
1. **ResNet-18 Data Split:** UNIFESP dataset consists of **1,738 DICOM images**. In the final stratified 3-way protocol, exactly **1,217 images were used for training**, **262 for validation**, and **259 for testing** (0 duplicates, 0 dropped images). Live evaluation on the 259 test images achieved **94.21% primary accuracy** (244/259 correct) and a **macro F1-score of 0.8745**.
2. **ResNet-50 506 vs 615 Image Mystery Solved:** The discrepancy where the paper reported 506 test images (238 fractured, 268 normal) instead of 615 FracAtlas test images stems from an **unintentional cross-dataset report misattribution in `analyze_fracture.py`**. The 506 test images belong to an external Kaggle dataset (`Bone_Fracture_Binary_Classification`) evaluated using `fracture_resnet18.pth`. The true FracAtlas test split contains all **615 images** (**506 non-fractured** and **109 fractured**). Live evaluation of the true ResNet-50 checkpoint (`fracture_fracatlas_resnet50_v3_best.pth`) on all 615 FracAtlas images achieved **87.97% accuracy** (541/615), **65.49% precision**, **67.89% recall**, and an **F1-score of 66.67%**.
3. **YOLO11s 109 Images vs 130 Instances:** 109 images and 130 instances are **both genuine and mutually consistent**. The test split contains exactly **109 image files**, which collectively contain **130 ground-truth fracture bounding box instances** (89 images with 1 box, 19 with 2 boxes, 1 with 3 boxes). Live execution confirmed genuine **YOLO11s** architecture (9.4M parameters, 21.4 GFLOPs) achieving **mAP@0.50 of 31.15%**, **mAP@0.50:0.95 of 12.07%**, and 53 predicted instances at 0.25 confidence.

---

## Section 1: ResNet-18 Body Part Classification Audit

### 1.1 Dataset Identification and Structure
- **Dataset:** UNIFESP X-ray body part classification dataset.
- **Master Files:** Located in `xray_all_model/dataset/`.
  - `train.csv`: 1,738 records, columns `['SOPInstanceUID', 'Target']`.
  - `train_metadata.csv`: 1,738 records, columns `['image_path', 'SOPInstanceUID', 'Target']`.
  - `dataset/train/`: 1,738 `.dcm` files on disk matching all SOPInstanceUIDs.
- **DICOM Pipeline:** Implemented in `xray_all_model/dataset.py`:
  ```python
  def load_dicom(path):
      ds = pydicom.dcmread(path)
      pixels = ds.pixel_array.astype(np.float32)
      if getattr(ds, "PhotometricInterpretation", "") == "MONOCHROME1":
          pixels = pixels.max() - pixels
      min_value, max_value = pixels.min(), pixels.max()
      pixels = (pixels - min_value) / (max_value - min_value) if max_value > min_value else np.zeros_like(pixels)
      return Image.fromarray((pixels * 255).clip(0, 255).astype(np.uint8)).convert("L")
  ```
  Grayscale images are resized to $(224, 224)$, converted to tensors, and repeated across 3 color channels.

### 1.2 Splitting Methodology & Counts
Two splitting implementations exist in the repository:
1. `prepare_split.py`: Initial 80/20 train/validation split producing **1,389 training** and **349 validation** images.
2. `prepare_test_split.py`: Final multi-label stratified split creating an independent unseen test set:
   - **Training Set (`train_split.csv`):** 1,217 images (70.02%)
   - **Validation Set (`val_split.csv`):** 262 images (15.07%)
   - **Test Set (`test_split.csv`):** 259 images (14.90%)
   - **Total:** 1,738 images (100.0%)

**Data Leakage Verification:**
- Train $\cap$ Validation: 0 overlap
- Train $\cap$ Test: 0 overlap
- Validation $\cap$ Test: 0 overlap
- Duplicate SOPInstanceUIDs across all splits: 0

### 1.3 Live Experimental Reproduction on Test Set
- **Checkpoint:** `models/body_part_resnet18.pth`
- **Architecture:** ResNet-18 with 22 output logits (`model.fc = nn.Linear(512, 22)`).
- **Execution:** All 259 unseen DICOM test images evaluated.
- **Results:**
  - Total Images: 259
  - Successfully Evaluated: 259 (100.0%)
  - Failed / Skipped: 0
  - Primary Classification Accuracy: **94.21%** ($244 / 259$)
  - Primary Macro Precision: **0.8675**
  - Primary Macro Recall: **0.9396**
  - Primary Macro F1-Score: **0.8745**
  - Primary Weighted F1-Score: **0.9433**
  - Multi-label F1 (threshold 0.80): Macro F1 = **0.8466**, Micro F1 = **0.8937**
  - Artifacts generated: `resnet18_evaluation/confusion_matrix.png`, `confusion_matrix.csv`, `per_class_metrics.csv`.

---

## Section 2: ResNet-50 Fracture Classification Audit & Discrepancy Investigation

### 2.1 The 506 vs 615 Image Paradox
The research paper reported **506 test images** (238 fractured and 268 non-fractured) with 98.81% accuracy, while the FracAtlas test split records **615 images**.

Our investigation reveals the forensic root cause:
1. **The True FracAtlas Split:**
   - In `prepare_fracatlas.py`, the FracAtlas dataset (4,083 images) was partitioned as follows:
     - Train: 2,857 images (2,356 non-fractured, 501 fractured)
     - Val: 611 images (504 non-fractured, 107 fractured)
     - Test: **615 images** (**506 non-fractured**, **109 fractured**)
   - Note that in FracAtlas, **506 is the count of non-fractured test images**.
2. **The Source of the 506 Test Images in the Paper:**
   - The directory `xray_all_model/fracture_dataset/archive (1)/Bone_Fracture_Binary_Classification/` contains an external Kaggle dataset.
   - Its `test/` directory contains:
     - `test/not fractured/`: **268 images**
     - `test/fractured/`: **238 images**
     - Total: **506 images**
3. **The Scripting Confusion in `analyze_fracture.py`:**
   - Script `evaluate_fracture_test.py` loaded `models/fracture_resnet18.pth` and evaluated it on the Kaggle dataset's 506 test images, saving `results/fracture_test_predictions.csv`.
   - Script `analyze_fracture.py` read this CSV and printed:
     ```python
     print("RESNET-50 FRACTURE CLASSIFICATION EVALUATION")
     ```
     and generated `results/fracture_classification_report.txt` stating:
     ```
     Total Test Images: 506
     NOT FRACTURED: 268, FRACTURED: 238
     Accuracy: 0.9881 (98.81%), Precision: 0.9915, Recall: 0.9832, F1-Score: 0.9873
     ```
   - These numbers were mistakenly transcribed into the paper as the performance of ResNet-50 on FracAtlas.

### 2.2 Genuine ResNet-50 Verification & Execution
- **Checkpoint:** `models/fracture_fracatlas_resnet50_v3_best.pth`
- **Architecture Validation:** State dictionary contains 320 tensors, Bottleneck residual blocks with `conv3`, and `fc.weight` of dimension `[1, 2048]`, confirming genuine **ResNet-50**.
- **Live Re-evaluation on the Complete FracAtlas Test Set (615 images):**
  - Evaluated Images: **615 / 615** (100.0%)
  - True Negatives (TN): **467**
  - False Positives (FP): **39** (Total Normal Ground Truth = 506)
  - False Negatives (FN): **35**
  - True Positives (TP): **74** (Total Fractured Ground Truth = 109)
  - **Accuracy:** **87.97%** ($541 / 615$)
  - **Precision:** **65.49%** ($74 / 113$)
  - **Recall:** **67.89%** ($74 / 109$)
  - **F1-Score:** **66.67%**
  - **ROC-AUC:** **0.8923**
  - **PR-AUC:** **0.7434**

| Evaluation Scenario | Test Images | Normal | Fractured | Accuracy | Precision | Recall | F1-Score |
|---|---:|---:|---:|---:|---:|---:|---:|
| Paper Reported (Kaggle Dataset via ResNet-18) | 506 | 268 | 238 | 98.81% | 99.15% | 98.32% | 98.73% |
| **Actual FracAtlas Ground Truth (ResNet-50)** | **615** | **506** | **109** | **87.97%** | **65.49%** | **67.89%** | **66.67%** |

---

## Section 3: YOLO11s Fracture Localization Audit

### 3.1 Verification of 109 Images vs 130 Instances
Reviewers questioned whether 109 images and 130 instances represent the actual test subset. Forensic parsing of `fracatlas_yolo/labels/test/` confirms:
- **Test Image Files (`images/test/`):** Exactly **109 images**.
- **Test Label Files (`labels/test/`):** Exactly **109 text files**.
- **Missing Labels / Missing Images:** 0.
- **Bounding Box Distribution:**
  - 89 images have 1 bounding box = 89 instances
  - 19 images have 2 bounding boxes = 38 instances
  - 1 image has 3 bounding boxes = 3 instances
  - **Total Ground-Truth Instances:** $89 + 38 + 3 = \mathbf{130\text{ instances}}$.

### 3.2 Model Variant Verification
- Checkpoint: `runs/fracatlas_localization/yolo11s_1024_test/weights/best.pt`.
- File size: 19.23 MB.
- Parameter count: **9,413,187 parameters** (YOLO11s; baseline YOLO11n is 2.6M parameters / 5.46 MB).
- Architecture: 101 layers, 21.4 GFLOPs.

### 3.3 Live Experimental Results on Test Split
- Images evaluated: 109
- Ground-truth target instances: 130
- Proposed candidate detections (conf $\ge 0.25$): 53
- **Precision:** **0.3813 (38.13%)**
- **Recall:** **0.3615 (36.15%)**
- **F1-Score:** **0.3711 (37.11%)**
- **mAP@0.50:** **0.3115 (31.15%)**
- **mAP@0.50:0.95:** **0.1207 (12.07%)**
- Output artifacts saved in `yolo_evaluation/` (`confusion_matrix.png`, `BoxPR_curve.png`, `BoxF1_curve.png`, batch prediction images).

---

## Section 4: Verified Model Hyperparameters

| Hyperparameter | ResNet-18 (Body Part) | ResNet-50 (Fracture) | YOLO11s (Localization) |
|---|---|---|---|
| **Architecture** | ResNet-18 (`torchvision.models`) | ResNet-50 (`torchvision.models`) | YOLO11s (`ultralytics`) |
| **Pretrained Weights** | `ResNet18_Weights.DEFAULT` | `ResNet50_Weights.DEFAULT` | `yolo11s.pt` (COCO) |
| **Dataset** | UNIFESP X-ray | FracAtlas | FracAtlas YOLO |
| **Input Resolution** | $224 \times 224$ | $320 \times 320$ | $1024 \times 1024$ |
| **Total Epochs** | 10 (Stage 1: 5, Stage 2: 5) | 25 max (Best: 13, Stopped: 19) | 10 |
| **Batch Size** | 8 | 16 | 2 |
| **Optimizer** | Adam | Adam | auto (SGD/AdamW) |
| **Initial Learning Rate** | $1 \times 10^{-3}$ (Stage 1) | $1 \times 10^{-3}$ (Stage 1) | 0.01 ($\text{lr}_0$) |
| **Fine-tuning Learning Rate** | $1 \times 10^{-5}$ (Stage 2) | $1 \times 10^{-5}$ (Stage 2) | 0.0001 (final $\text{lrf} \times \text{lr}_0$) |
| **Weight Decay** | 0.0 | $1 \times 10^{-4}$ | 0.0005 |
| **Momentum** | 0.9 ($\beta_1$) | 0.9 ($\beta_1$) | 0.937 |
| **Warmup Epochs** | N/A | N/A | 3.0 |
| **Patience** | N/A (full 10 epochs) | 6 (Early stopping) | 10 |
| **Loss Function** | Weighted `BCEWithLogitsLoss` | Weighted `BCEWithLogitsLoss` | Bounding Box + Class Loss |
| **Random Seed** | 42 | 42 | 42 |

---

## Section 5: Recommendations for Paper Revision

1. **Clarify the FracAtlas ResNet-50 Test Metrics:**
   Update the fracture classification test results table from the erroneous 506-image Kaggle dataset to the genuine 615-image FracAtlas test split (87.97% accuracy, 66.67% F1-score, 0.8923 ROC-AUC).
2. **Present External Validation:**
   If desired, keep the 506-image results as **cross-dataset generalization / external validation**, clearly labeling it as ResNet-18 evaluated on the Kaggle Bone Fracture Binary Classification dataset (98.81% accuracy).
3. **Explicitly Differentiate YOLO Images vs Instances:**
   Clearly state in the object detection section: *"The YOLO11s test set consists of 109 X-ray images containing 130 ground-truth fracture instances across hand, leg, hip, and shoulder radiographs."*
4. **ResNet-18 Protocol Documentation:**
   Confirm that the final body part classification model was tested on 259 unseen DICOM images under a 70/15/15 stratified protocol, achieving 94.21% accuracy.
