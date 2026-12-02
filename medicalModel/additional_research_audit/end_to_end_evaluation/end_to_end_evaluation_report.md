# End-to-End Integrated Framework Evaluation Report

**Auditor:** Senior Deep Learning Researcher & Experimental Reproducibility Specialist  
**Evaluation Date:** November 24, 2026  
**Pipeline Evaluated:** ResNet-18 (Body Part) $\rightarrow$ ResNet-50 (Fracture Classification) $\rightarrow$ YOLO11s (Fracture Localization)  
**Execution Environment:** CPU (13th Gen Intel Core i5-1335U, 12 logical processors, 16 GB RAM)  

---

## 1. Integrated Architecture & Execution Flow

Forensic analysis of `xray_all_model/app.py` and `combined_prediction.py` establishes the true operational architecture of the integrated framework:

```
[Input Radiograph]
        │
        ├──► Stage 1: ResNet-18 (Body Part Classifier)
        │      Input: 224x224x3 (Repeated grayscale)
        │      Output: Sigmoid probabilities across 22 UNIFESP body parts
        │      Decision Rule: argmax for Primary Label; threshold >= 0.80 for multi-label
        │
        ├──► Stage 2: ResNet-50 (Fracture Classifier)
        │      Input: 320x320x3 (ImageNet normalized)
        │      Output: Sigmoid probability P(fracture)
        │      Decision Rule: P(fracture) >= 0.50 (or 0.55) -> is_fractured = True
        │
        └──► Stage 3: YOLO11s (Fracture Localization)
               Cascading Gate: Executed ONLY IF Stage 2 predicts is_fractured == True
               Input: 1024x1024x3
               Output: Bounding boxes [x1, y1, x2, y2] with confidence scores
```

### Critical Architectural Observations:
1. **Parallel vs. Sequential:** Stage 1 (Body Part) and Stage 2 (Fracture) run in parallel from the raw input image.
2. **Cascading Gating (Error Bottleneck):** Stage 3 (YOLO) is strictly conditional on Stage 2 (`if fracture_result["is_fractured"]: predict_localization(...)`). If Stage 2 produces a False Negative, Stage 3 is never invoked.
3. **Absence of Anatomical Conditioning:** Predictions from Stage 1 (e.g. "Hand" vs. "Leg") are not passed as priors or conditioning variables into Stage 2 or Stage 3. They serve solely for user-facing report generation.

---

## 2. Common Annotated Test Dataset & Data Leakage Audit

### 2.1 Identification of Common Annotations
To evaluate the complete three-stage pipeline, images must possess:
1. Ground-truth body-part labels (Stage 1).
2. Ground-truth fracture classification status (Stage 2).
3. Ground-truth bounding box localization coordinates (Stage 3).

Across all project datasets:
- **UNIFESP (`dataset/`):** Contains only body-part labels (no fracture status, no bounding boxes).
- **Bone_Fracture_Binary_Classification (`fracture_dataset/`):** Contains only binary fracture classes (no body parts, no bounding boxes).
- **FracAtlas (`fracatlas/` & `fracatlas_yolo/`):** The **only dataset** providing anatomical region labels (`hand`, `leg`, `hip`, `shoulder`, `mixed`), binary fracture ground truth (0 or 1), and PASCAL VOC bounding box annotations.

### 2.2 Data Leakage & Cross-Split Contamination Audit
A critical finding was uncovered regarding the split implementations:
- In `prepare_fracatlas.py`, 4,083 images were split using `pandas.DataFrame.sample(random_state=42)` into Train (2,857), Val (611), and Test (615).
- In `prepare_fracatlas_yolo.py`, the 717 fractured images were split using Python's `random.shuffle()` with `random.seed(42)` into Train (501), Val (107), and Test (109).
- Because `pandas.sample()` and Python's `random.shuffle()` employ different pseudorandom number generators, the 109 YOLO test images are distributed across ResNet-50 partitions as follows:
  - **71 images** were present in ResNet-50's **Training set**.
  - **19 images** were present in ResNet-50's **Validation set**.
  - **19 images** were present in ResNet-50's **Test set**.

### 2.3 Evaluation Cohort
The primary eligible common test set comprises the **109 test images** from `fracatlas_yolo/images/test/`, where complete ground-truth annotations exist across all three tasks.

---

## 3. End-to-End Experimental Performance Metrics

The complete production inference pipeline was executed live across all 109 test images.

### 3.1 Stage-Wise Prediction Correctness

| Pipeline Stage | Eligible Images | Successfully Executed | Correct Predictions | Incorrect Predictions | Accuracy / Hit Rate |
|---|---:|---:|---:|---:|---:|
| **Stage 1 (ResNet-18 Body Part)** | 109 | 109 (100%) | 31 | 78 | **28.44%** |
| **Stage 2 (ResNet-50 Fracture Class)** | 109 | 109 (100%) | 79 | 30 | **72.48%** |
| **Stage 3 (YOLO11s Cascaded Localization)** | 109 | 79 (72.48%) | 37 | 72 | **33.94%** |
| **Integrated Pipeline (All 3 Correct)** | **109** | **109 (100%)** | **12** | **97** | **11.01%** |

### 3.2 Key Metric Definitions & Formulas:
1. **Pipeline Execution Success Rate:**
   $$\text{Execution Success Rate} = \frac{\text{Images Executed without Crash}}{\text{Eligible Test Images}} = \frac{109}{109} = \mathbf{100.00\%}$$
2. **All-Three-Stages Correctness Rate:**
   $$\text{All-Three Correct Rate} = \frac{\sum (\text{Stage 1 Correct} \land \text{Stage 2 Correct} \land \text{Stage 3 Hit})}{\text{Eligible Test Images}} = \frac{12}{109} = \mathbf{11.01\%}$$
   *(Note: Multiplying independent probabilities would estimate $0.2844 \times 0.7248 \times 0.3394 = 6.99\%$. The true empirical joint success rate is 11.01%, proving correlation between stage successes).*
3. **Stage 3 Conditional vs. Overall Hit Rate:**
   - Out of the 79 images where Stage 2 correctly predicted fracture, YOLO11s achieved a True Positive detection ($\text{IoU} \ge 0.50$) on **37 images** ($37 / 79 = \mathbf{46.84\%}$).
   - Relative to the full 109 fractured cohort, the cascaded hit rate is $37 / 109 = \mathbf{33.94\%}$.

---

## 4. Inference Latency & Throughput Analysis

Measurements were collected on the host CPU using high-resolution monotonic timers (`time.perf_counter()`), preceded by 5 warm-up iterations. Preprocessing (resizing, tensor conversion, normalization) and postprocessing (sigmoid thresholding, NMS) are included.

| Component | Mean Latency (ms) | Median Latency (ms) | 95th Percentile (ms) | Throughput (img/s) |
|---|---:|---:|---:|---:|
| **Stage 1 (ResNet-18 Body Part)** | 38.55 ms | 30.87 ms | 69.83 ms | 25.94 img/s |
| **Stage 2 (ResNet-50 Fracture Class)** | 146.01 ms | 124.05 ms | 230.53 ms | 6.85 img/s |
| **Stage 3 (YOLO11s Localization)** | 379.79 ms | 333.77 ms | 563.15 ms | 2.63 img/s |
| **Total Integrated Pipeline** | **452.66 ms** | **469.22 ms** | **807.41 ms** | **2.21 img/s** |

---

## 5. Failure Case & Error Propagation Analysis

Detailed failure records are cataloged in `failure_analysis.csv`:

1. **Stage 1 Domain Shift Failure (78 / 109 images missed):**
   ResNet-18 was trained on UNIFESP DICOM X-rays. When evaluated on FracAtlas JPEG X-rays, severe out-of-distribution domain shift occurs. The model frequently misclassifies hand and wrist radiographs as `Feet`, `Knee`, or `Chest`.
2. **Cascading Error Propagation from Stage 2 (30 images blocked):**
   ResNet-50 produced 30 False Negatives on the 109 fractured test set. Because the production pipeline gates Stage 3 behind Stage 2, **all 30 images were completely bypassed by YOLO11s**, causing unavoidable localization misses regardless of YOLO's capability.
3. **Stage 3 Localization Misses (42 images missed when executed):**
   Among the 79 images passed to YOLO11s, 42 images failed to achieve an $\text{IoU} \ge 0.50$ detection due to subtle hair-line fractures or low detection confidence below the 0.10 threshold.
