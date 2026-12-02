# Response to Reviewers – Technical Audit and Verification

This document provides formal, experimentally verified, and evidence-based answers to the six reviewer questions regarding the deep learning models for X-ray body part classification, fracture classification, and fracture localization.

---

### Question 1: How many training images were used for ResNet-18?

**Direct Answer:**
**1,217 images** were used for training the final ResNet-18 body part classification model.

**Detailed Evidence & Verification:**
1. **Dataset Source:** The model utilizes the UNIFESP X-ray body part classification dataset located at `xray_all_model/dataset/`. The original master annotation file `train.csv` contains exactly **1,738 records** across 22 body part classes, and the DICOM directory `dataset/train/` contains exactly **1,738 DICOM files (`.dcm`)**.
2. **DICOM Ingestion:** In `xray_all_model/dataset.py` (lines 58–84, `load_dicom()`), images are read directly from raw DICOM files via `pydicom.dcmread()`, inverted if `PhotometricInterpretation == "MONOCHROME1"`, min-max normalized, resized to $224 \times 224$, and expanded to 3 channels.
3. **Data Splitting:**
   - In the initial development phase (`prepare_split.py`), an 80/20 train/validation split was tested (1,389 training images and 349 validation images).
   - In the final experimental pipeline (`prepare_test_split.py`, lines 18–20), a stratified 70% / 15% / 15% train/val/test split was established to reserve an independent, unseen test set.
   - The verified splits in `xray_all_model/dataset/` are:
     - `train_split.csv`: **1,217 images** (70.02%)
     - `val_split.csv`: **262 images** (15.07%)
     - `test_split.csv`: **259 images** (14.90%)
     - Total: **1,738 images** ($1217 + 262 + 259 = 1738$).
4. **Data Integrity:** Verification confirmed **0 duplicate SOPInstanceUIDs**, **0 missing files**, and **0 failed loads** among the 1,217 training images. All 1,217 images were successfully loaded and used across the 10 training epochs in `train_body_part.py`.

---

### Question 2: How many validation images were used for ResNet-18?

**Direct Answer:**
**262 images** were used for validation in the final 3-way split model evaluation. (An earlier preliminary 80/20 split used 349 validation images).

**Detailed Evidence & Verification:**
1. **Validation Split File:** The validation set is defined in `xray_all_model/dataset/val_split.csv` and contains exactly **262 rows**.
2. **DataLoader Configuration:** In `train_body_part.py` (lines 368–396), `val_dataset = XRayDataset("dataset/val_split.csv")` initializes the validation loader with `batch_size=8`, evaluating all 262 samples after each training epoch.
3. **Zero Data Leakage / Overlap Check:**
   - $\text{Train} \cap \text{Validation} = 0$ SOPInstanceUIDs.
   - $\text{Train} \cap \text{Test} = 0$ SOPInstanceUIDs.
   - $\text{Validation} \cap \text{Test} = 0$ SOPInstanceUIDs.
4. **Historical Note:** The preliminary script `test_validation_predictions.py` generated `validation_predictions.csv` with 349 images because it evaluated the earlier 80/20 split ($1738 \times 0.20 \approx 348 + 1 = 349$). In the final manuscript, **262 images** is the verified validation count corresponding to the final 70/15/15 protocol.

---

### Question 3: How many testing images were used for ResNet-18?

**Direct Answer:**
**259 unseen testing images** were used for testing the ResNet-18 model. On live re-execution of the trained checkpoint `models/body_part_resnet18.pth` on this test set, the model achieved **94.21% primary body-part accuracy**, a **macro F1-score of 0.8745**, and a **weighted F1-score of 0.9433**.

**Detailed Evidence & Metrics:**
1. **Test Dataset:** Located at `xray_all_model/dataset/test_split.csv` (259 DICOM images). None of these images were present in training or validation.
2. **Experimental Execution:** The trained checkpoint `models/body_part_resnet18.pth` was executed on all 259 test images. Exactly 259 images were loaded without a single failure or skipped file.
3. **Verified Classification Performance:**
   - **Total Test Images:** 259
   - **Successfully Evaluated:** 259 (100.0%)
   - **Failed / Skipped:** 0
   - **Correct Predictions:** 244
   - **Incorrect Predictions:** 15
   - **Primary Accuracy:** **94.21%** ($244 / 259$)
   - **Macro Precision:** 0.8675
   - **Macro Recall:** 0.9396
   - **Macro F1-Score:** 0.8745
   - **Weighted Precision:** 0.9586
   - **Weighted Recall:** 0.9421
   - **Weighted F1-Score:** 0.9433
   - **Multi-label F1-Score (Threshold = 0.80):** Macro F1 = 0.8466, Micro F1 = 0.8937
4. **Confusion Matrix Artifacts:** The complete $22 \times 22$ confusion matrix CSV and publication-ready heatmap plot are saved in `research_audit_report/resnet18_evaluation/`.

---

### Question 4: Why does ResNet-50 report 506 instead of 615 test images?

**Direct Answer:**
The reporting of **506 test images** (consisting of **238 fractured** and **268 non-fractured** images) in the paper was caused by a **cross-dataset evaluation labeling error in the analysis script `analyze_fracture.py`**, rather than image corruption, filtering, or dropped files. 

The true, verified FracAtlas test split contains all **615 images** (**506 non-fractured** and **109 fractured**), on which the actual ResNet-50 model (`fracture_fracatlas_resnet50_v3_best.pth`) achieves **87.97% accuracy** and an **F1-score of 66.67%**.

**Detailed Investigation & Forensic Evidence:**
1. **The FracAtlas Ground Truth (615 Images):**
   - The FracAtlas dataset (`fracatlas/prepared/`) split is:
     - Training: 2,857 images (2,356 non-fractured, 501 fractured)
     - Validation: 611 images (504 non-fractured, 107 fractured)
     - Testing: **615 images** (**506 non-fractured**, **109 fractured**)
     - Total: **4,083 images** ($2857 + 611 + 615 = 4083$)
   - Notice that in FracAtlas, the number of **non-fractured test images is exactly 506**.
2. **The Source of the 506 Images (238 Fractured / 268 Non-Fractured):**
   - The repository contains a second dataset under `xray_all_model/fracture_dataset/archive (1)/Bone_Fracture_Binary_Classification/Bone_Fracture_Binary_Classification/`.
   - Inspection of its directory structure revealed:
     - `train/`: 9,246 images (4,640 not fractured, 4,606 fractured)
     - `val/`: 829 images (492 not fractured, 337 fractured)
     - `test/`: **506 images** (**268 not fractured**, **238 fractured**)
3. **The Script Execution Trail:**
   - In `xray_all_model/evaluate_fracture_test.py`, the model `models/fracture_resnet18.pth` was evaluated on the Kaggle dataset's `test/` folder (506 images), generating `results/fracture_test_predictions.csv` (506 rows: 268 not fractured, 238 fractured).
   - In `xray_all_model/analyze_fracture.py` (lines 58–60, 760), the script read `results/fracture_test_predictions.csv` but printed the header:
     `"RESNET-50 FRACTURE CLASSIFICATION EVALUATION"` and generated `results/fracture_classification_report.txt` stating:
     `Total Test Images: 506 (NOT FRACTURED: 268, FRACTURED: 238), Accuracy: 0.9881, Precision: 0.9915, Recall: 0.9832, F1-Score: 0.9873`.
   - These 506-image metrics were inadvertently copied into the research paper under the heading of ResNet-50.
4. **Architectural Verification of the Checkpoint:**
   - `models/fracture_resnet18.pth` is indeed a ResNet-18 (122 weight tensors, BasicBlock, `fc.weight`: `[1, 512]`).
   - The genuine ResNet-50 model is stored in `models/fracture_fracatlas_resnet50_v3_best.pth` and `fracture_fracatlas_resnet50_v3.pth`. Inspection confirms it has 320 state dictionary tensors, Bottleneck architecture, `fc.weight`: `[1, 2048]`, and metadata tags `architecture: 'ResNet50'`, `dataset: 'FracAtlas'`, `best_epoch: 13`.
5. **Live Verification on FracAtlas (615 Images):**
   - We re-executed `fracture_fracatlas_resnet50_v3_best.pth` across all 615 FracAtlas test images.
   - All 615 images were successfully loaded and evaluated:
     - True Negatives: **467**
     - False Positives: **39** (Total Normal = $467 + 39 = 506$)
     - False Negatives: **35**
     - True Positives: **74** (Total Fractured = $74 + 35 = 109$)
     - **Accuracy:** **87.97%** ($541 / 615$)
     - **Precision:** **65.49%** ($74 / 113$)
     - **Recall:** **67.89%** ($74 / 109$)
     - **F1-Score:** **66.67%**
     - **ROC-AUC:** **0.8923**
     - **PR-AUC:** **0.7434**

**Recommendation for Paper Revision:**
Update the research paper table to report the true FracAtlas ResNet-50 test set of **615 images** (506 non-fractured, 109 fractured) with **87.97% accuracy** and **66.67% F1-score**, or clearly present both datasets as primary (FracAtlas, 615 images) and cross-dataset external validation (Kaggle dataset, 506 images).

---

### Question 5: Are 109 images and 130 instances the actual YOLO11s test subset?

**Direct Answer:**
**Yes, absolutely.** **109 images** and **130 instances** are the verified, exact ground-truth numbers for the FracAtlas YOLO test split.
- **109** is the number of **test image files**.
- **130** is the number of **annotated fracture bounding box instances** across those 109 images.

**Detailed Evidence & Verification:**
1. **Annotation Breakdown in `fracatlas_yolo/labels/test/`:**
   - Every single one of the 109 test images has a corresponding `.txt` label file (0 missing images, 0 missing labels).
   - Frequency distribution of bounding boxes per image:
     - **89 images** have exactly **1 fracture bounding box** ($89 \times 1 = 89$ instances)
     - **19 images** have exactly **2 fracture bounding boxes** ($19 \times 2 = 38$ instances)
     - **1 image** has exactly **3 fracture bounding boxes** ($1 \times 3 = 3$ instances)
     - Total Images: $89 + 19 + 1 = \mathbf{109\text{ images}}$
     - Total Instances: $89 + 38 + 3 = \mathbf{130\text{ fracture instances}}$
2. **Model Architecture Verification:**
   - The checkpoint `runs/fracatlas_localization/yolo11s_1024_test/weights/best.pt` has a file size of **19.23 MB**, with **101 layers, 9,413,187 parameters, and 21.4 GFLOPs**, confirming it is genuine **YOLO11s** (not YOLO11n, which is 5.46 MB and 2.6M parameters).
3. **Official Test Evaluation Results (Executed live at input size 1024):**
   - **Test Images Evaluated:** 109
   - **Ground-Truth Instances:** 130
   - **Predicted Instances (at conf threshold 0.25):** 53
   - **Precision (Box P):** **0.3813 (38.13%)**
   - **Recall (Box R):** **0.3615 (36.15%)**
   - **F1-Score:** **0.3711 (37.11%)**
   - **mAP@0.50:** **0.3115 (31.15%)**
   - **mAP@0.50:0.95:** **0.1207 (12.07%)**
4. **Clarity Distinction for Reviewers:**
   - Test Images $\neq$ Ground-Truth Instances $\neq$ Predicted Instances.
   - Test images = 109.
   - Ground-truth fracture targets = 130.
   - Detections proposed by model at 0.25 confidence = 53.

---

### Question 6: What are the training hyperparameters for all three models?

**ResNet-18 (Body Part Classification):**
- **Architecture:** ResNet-18 (`torchvision.models.resnet18`)
- **Pretrained Weights:** ImageNet-1K default (`ResNet18_Weights.DEFAULT`)
- **Dataset:** UNIFESP X-ray body part dataset (1,738 total: 1,217 train / 262 val / 259 test)
- **Input Image Size:** $224 \times 224$
- **Epochs:** 10 total (Stage 1: 5 epochs head only; Stage 2: 5 epochs fine-tuning layer 4 and head)
- **Batch Size:** 8
- **Optimizer:** Adam
- **Learning Rate:** Stage 1 = $1 \times 10^{-3}$ (0.001); Stage 2 = $1 \times 10^{-5}$ (0.00001)
- **Weight Decay:** 0.0 (default Adam)
- **Learning Rate Scheduler:** None (two-tier fixed learning rate)
- **Loss Function:** `nn.BCEWithLogitsLoss(pos_weight=pos_weights)` with inverse-frequency class weighting
- **Data Augmentation:** DICOM windowing/min-max scaling, Grayscale to 3-channel broadcast, resize to $224 \times 224$, ToTensor normalization
- **Random Seed:** 42

**ResNet-50 (Fracture Classification):**
- **Architecture:** ResNet-50 (`torchvision.models.resnet50`)
- **Pretrained Weights:** ImageNet-1K default (`ResNet50_Weights.DEFAULT`)
- **Dataset:** FracAtlas (4,083 total: 2,857 train / 611 val / 615 test)
- **Input Image Size:** $320 \times 320$
- **Epochs:** 25 maximum (Stage 1: 5 epochs head only; Stage 2: 20 epochs full backbone; early stopping patience 6 stopped at epoch 19; best checkpoint at Epoch 13)
- **Batch Size:** 16
- **Optimizer:** Adam
- **Learning Rate:** Stage 1 = $1 \times 10^{-3}$; Stage 2 = $1 \times 10^{-5}$
- **Weight Decay:** $1 \times 10^{-4}$ (0.0001)
- **Learning Rate Scheduler:** Validation F1-score tracking with early stopping
- **Loss Function:** `nn.BCEWithLogitsLoss()` with class weighting
- **Data Augmentation:** Random Horizontal Flip, Random Rotation ($\pm 15^\circ$), Color Jitter, Affine transforms, Resize to $320 \times 320$, ImageNet normalization
- **Random Seed:** 42

**YOLO11s (Fracture Localization):**
- **Architecture:** YOLO11s (`ultralytics.models.yolo.detect`)
- **Pretrained Weights:** `yolo11s.pt` (COCO pre-trained)
- **Dataset:** FracAtlas YOLO (717 images: 501 train / 107 val / 109 test)
- **Input Image Size:** $1024 \times 1024$ (`imgsz=1024`)
- **Epochs:** 10 epochs
- **Batch Size:** 2
- **Optimizer:** auto (Ultralytics auto SGD/AdamW)
- **Learning Rate:** Initial $\text{lr}_0 = 0.01$, Final $\text{lrf} = 0.01$ (decaying to 0.0001)
- **Momentum:** 0.937 (warmup momentum = 0.8)
- **Weight Decay:** 0.0005
- **Warmup:** 3.0 epochs
- **Patience:** 10 epochs
- **Workers:** 0
- **Data Augmentation:** Mosaic = 0.3, close_mosaic = 10, horizontal flip (fliplr = 0.5), HSV color jitter (hsv_h = 0.015, hsv_s = 0.7, hsv_v = 0.4), translate = 0.1, scale = 0.5
- **Hardware & Duration:** CPU (Intel Core i5-1335U), total training duration = 12,669.7 seconds (~3.52 hours)
