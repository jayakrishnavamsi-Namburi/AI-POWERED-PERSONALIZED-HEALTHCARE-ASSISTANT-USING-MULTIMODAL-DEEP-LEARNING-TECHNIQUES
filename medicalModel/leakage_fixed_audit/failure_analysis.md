# Comprehensive Failure Analysis & Architectural Diagnostics
**Project:** Three-Stage Medical X-ray Fracture Detection Framework  
**Models:** ResNet-18 (Body Part), ResNet-50 (Fracture Classification), YOLO11s (Fracture Localization)  
**Datasets:** UNIFESP X-ray (DICOM) & FracAtlas (JPEG)  
**Audit Date:** November 2026  
**Auditor Status:** Senior Machine Learning Research Auditor  

---

## 1. Executive Summary

This failure analysis details the experimental failure modes, statistical vulnerabilities, and architectural bottlenecks identified in the three-stage medical X-ray fracture detection framework. 

Previous project audits revealed severe cross-split dataset leakage between Stage 2 (ResNet-50) and Stage 3 (YOLO11s), uncalibrated confidence thresholds, and phantom evaluation cohorts (specifically, the conflation of a 506-image external Kaggle dataset with the 615-image FracAtlas test partition). Following the establishment of a deduplicated, zero-leakage unified manifest and retraining on CPU, this report provides a clinical and empirical diagnosis of failure modes across all stages.

---

## 2. Dataset Leakage & Data Hygiene Failures

### 2.1 Cross-Split Leakage Mechanism
In the legacy project implementation, dataset splitting was performed independently across submodules:
1. `prepare_split.py` partitioned the FracAtlas classification dataset for ResNet-50.
2. `prepare_fracatlas_yolo.py` independently partitioned fractured images and bounding-box coordinates for YOLO.

Because random split seeds were not synchronized and file hashes were not verified, **72 fractured images** designated as validation or test images in YOLO11s were simultaneously ingested into ResNet-50's training set. This created cross-split contamination:
- YOLO11s localization was evaluated on images whose global image features had already been memorized during ResNet-50 training.
- Reported cascading pipeline metrics were artificially inflated.

### 2.2 Intra-Dataset File Duplication
Automated cryptographic SHA-256 auditing identified **15 duplicate image files** within the raw FracAtlas release (4,083 files):
- **11 normal duplicate pairs** (e.g., identical scans saved under distinct IDs such as `IMG0000000.jpg` and `IMG0000001.jpg` with identical pixel hashes).
- **4 fractured duplicate pairs**.

Left uncorrected, these duplicates crossed split boundaries, leaking identical training images directly into evaluation splits.

### 2.3 Corrective Resolution
A single unified manifest was constructed (`unified_fracatlas_split.csv`):
- Exact deduplication reduced the total pool to **4,068 unique images** (713 Fractured, 3,355 Normal).
- Seed-locked stratified 70/15/15 splitting ensured consistent image assignment:
  - **Train:** 2,847 images (499 Fractured, 2,348 Normal)
  - **Validation:** 609 images (106 Fractured, 503 Normal)
  - **Test:** 612 images (108 Fractured, 504 Normal)
- YOLO11s was strictly constrained to the fractured subset of each partition:
  - **Train:** 499 images (648 instances)
  - **Validation:** 106 images (139 instances)
  - **Test:** 108 images (128 instances)
- Automated verification confirmed **0 image overlaps, 0 hash overlaps, and 0 missing label files**.

---

## 3. Stage 2 (ResNet-50) Failure Modes on Held-Out Test Set

The retrained ResNet-50 model was evaluated on the **612 completely unseen, leakage-free held-out test images** (108 fractured, 504 normal).

### 3.1 Empirical Test Results Summary
| Metric | Default Threshold (0.50) | Validated Optimal Threshold (0.60) | Denominator |
| :--- | :---: | :---: | :--- |
| **Accuracy** | **82.19%** (503 / 612) | **84.97%** (520 / 612) | 612 test images |
| **Precision** | **49.62%** (66 / 133) | **61.43%** (43 / 70) | Predicted positives |
| **Recall (Sensitivity)** | **61.11%** (66 / 108) | **39.81%** (43 / 108) | 108 true fractures |
| **Specificity** | **86.71%** (437 / 504) | **94.64%** (477 / 504) | 504 true normals |
| **F1-Score** | **54.77%** | **48.31%** | Harmonic mean |
| **ROC-AUC** | **0.8154** | **0.8154** | Full curve |
| **PR-AUC** | **0.5737** | **0.5737** | Baseline = 0.176 |

### 3.2 Confusion Matrix (Threshold = 0.50)
- **True Positives (TP):** 66
- **True Negatives (TN):** 437
- **False Positives (FP):** 67
- **False Negatives (FN):** 42

### 3.3 Clinical Failure Analysis of False Negatives (FN = 42)
False negatives represent missed fractures, carrying substantial clinical risk:
1. **Subtle Hairline & Non-Displaced Fissures:** Micro-fissures in phalanges, metacarpals, or distal radius cortex lacking significant cortical step-off or periosteal reaction fail to activate ResNet-50's global average pooling feature maps.
2. **Pediatric Physis & Growth Plate Ambiguity:** Open epiphyses and irregular growth plates in pediatric extremity X-rays mimic fracture lines, leading the model's feature representations to treat true fractures near joints as benign developmental anatomy.
3. **Contrast & Exposure Artifacts:** Underexposed extremity scans with poor bone mineral contrast prevent high-frequency edge detection in deep residual blocks.

### 3.4 Clinical Failure Analysis of False Positives (FP = 67)
False positives trigger unnecessary downstream localization and clinical alarm:
1. **Surgical Fixation Hardware:** Metallic plates, K-wires, intramedullary rods, and orthopaedic screws produce extreme high-density contrast that strongly activates convolutional feature detectors trained on trauma radiographs.
2. **Superimposed Overlapping Cortices:** Complex anatomical geometry, particularly oblique views of the carpal/tarsal bones and pelvic girdle, produces edge discontinuities that mimic cortical fractures.
3. **Severe Degenerative Osteophytes:** Bone spurs, osteoarthritic sclerotic margins, and chronic joint remodeling resemble acute cortical disruption.

---

## 4. Stage 1 (ResNet-18) Domain Shift & Granularity Mismatch

### 4.1 In-Domain Performance (UNIFESP)
- Tested on 259 held-out UNIFESP DICOM test images.
- Achieved **94.21% classification accuracy** (F1 = 0.9419) across 22 granular anatomical categories.

### 4.2 Cross-Domain Vulnerability on FracAtlas
When evaluating Stage 1 against FracAtlas:
1. **Granularity Incompatibility:** ResNet-18 outputs 22 granular body parts (e.g., Forearm, Wrist, Finger, Lower Leg, Clavicles), whereas FracAtlas only records 5 coarse categories (`hand`, `leg`, `hip`, `shoulder`, `mixed`). Mapping requires lossy heuristic grouping.
2. **Photometric Acquisition Shift:** UNIFESP comprises raw 12/16-bit DICOM hospital archives windowed to grayscale, whereas FracAtlas comprises post-processed, compressed 8-bit JPEG scans from varied outpatient clinics with embedded annotations, physical markers, and variable gamma curves.
3. **Recommendation:** ResNet-18 must be fine-tuned or head-adapted on FracAtlas JPEG data before deployment in a unified clinic intake pipeline.

---

## 5. Architectural Bottlenecks & Cascading Pipeline Dependencies

```mermaid
flowchart TD
    A["Input Medical X-ray"] --> B["Stage 1: ResNet-18<br>(Anatomical Body Part)"]
    B --> C["Stage 2: ResNet-50<br>(Fracture Classification)"]
    C -->|"Fracture Probability >= 0.50<br>(TP = 66, FP = 67)"| D["Stage 3: YOLO11s<br>(Bounding Box Localization)"]
    C -->|"Fracture Probability < 0.50<br>(TN = 437, FN = 42)"| E["Pipeline Terminates<br>(Normal / Cleared)"]
    D --> F["Cascaded Detection Output<br>(Boxes, Confidence, Coordinates)"]
    E --> G["Cascaded Miss<br>(42 True Fractures Never Analyzed by YOLO)"]
```

### 5.1 The Cascaded Pipeline Bottleneck
In the production sequential pipeline, Stage 2 acts as a hard filter:
- If Stage 2 predicts **Negative (0)**, Stage 3 is **never invoked**.
- Because ResNet-50 produced **42 False Negatives** on the test set, exactly **38.89% of true fractures are prematurely terminated** before YOLO11s can attempt localization.
- Even if YOLO11s possessed 100% localization precision, the end-to-end framework sensitivity is bounded by Stage 2 sensitivity (61.11%).

### 5.2 Mitigation Strategies for Clinical Production
1. **Dual-Trigger Architecture (Ensemble / Parallel Inference):**
   - Execute Stage 2 and Stage 3 concurrently on trauma cases. If Stage 3 detects a high-confidence bounding box (conf > 0.60), override a borderline Stage 2 negative.
2. **Asymmetric Operating Thresholds:**
   - Lower Stage 2 decision threshold to **0.35 - 0.40** for trauma referrals to achieve >80% sensitivity, trading off increased Stage 3 execution overhead for minimal missed fractures.
3. **Multi-Scale Feature Fusion:**
   - Feed YOLO11s backbone feature maps back into ResNet-50 classification head to jointly classify and localize.

---

## 6. Audit Conclusion

The elimination of cross-split data leakage provides the first mathematically honest, scientifically reproducible evaluation of this framework. While the system demonstrates robust normal clearance (86.71% specificity) and solid ROC-AUC (0.8154), the hard cascading architecture creates a substantial sensitivity bottleneck that must be addressed prior to clinical diagnostic use.
