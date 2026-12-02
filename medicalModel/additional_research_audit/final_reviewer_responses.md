# Final Reviewer Responses – End-to-End Pipeline, YOLO Dataset & Hardware Audit

This document delivers rigorous, publication-grade responses to the five additional reviewer queries, supported by reproducible live experiments and verified codebase artifacts.

---

### Question 1: Has the complete integrated framework been evaluated end to end on a common annotated test set?

**Response:**
**Yes.** The complete three-stage integrated pipeline (ResNet-18 $\rightarrow$ ResNet-50 $\rightarrow$ YOLO11s) was executed live across the common annotated test set of **109 images** from the FracAtlas dataset (the only dataset in the project providing simultaneous ground truth for body part, fracture classification, and localization bounding boxes).

**Key Performance Metrics:**
* **Common Test Dataset:** FracAtlas YOLO test split (`fracatlas_yolo/images/test/`, 109 radiographs).
* **Pipeline Execution Success Rate:** **100.00%** (109 / 109 images processed without runtime errors or crashes).
* **Stage 1 (ResNet-18 Body Part Classification) Accuracy:** **28.44%** (31 / 109 correct; impacted by domain shift from UNIFESP training DICOMs to FracAtlas JPEGs).
* **Stage 2 (ResNet-50 Fracture Classification) Accuracy:** **72.48%** (79 / 109 True Positives, 30 False Negatives).
* **Stage 3 (YOLO11s Fracture Localization Cascaded Hit Rate):** **33.94%** (37 / 109 images with $\ge 1$ True Positive detection at $\text{IoU} \ge 0.50$). Among the 79 images where Stage 2 invoked Stage 3, the localization success rate was **46.84%** (37 / 79).
* **All-Three-Stages Success Rate:** **11.01%** (Exactly **12 out of 109 images** were correctly classified and localized across all three stages simultaneously).
  *(Note: Simply multiplying individual stage accuracies would artificially underestimate joint performance at $28.44\% \times 72.48\% \times 33.94\% = 6.99\%$. The true empirical joint success rate is 11.01%).*

---

### Question 2: What is the average inference time per image for the complete integrated framework?

**Response:**
The complete integrated framework achieved an average end-to-end latency of **452.66 ms per image** (equivalent to a throughput of **2.21 images/second**) running on a single host CPU without GPU acceleration.

**Stage-Wise Latency Breakdown (measured with high-resolution timers over 109 images after 5 warm-up cycles):**
* **Stage 1 (ResNet-18 Body Part):** Mean = **38.55 ms** | Median = **30.87 ms** | P95 = **69.83 ms** | Throughput = **25.94 img/s**
* **Stage 2 (ResNet-50 Fracture Classification):** Mean = **146.01 ms** | Median = **124.05 ms** | P95 = **230.53 ms** | Throughput = **6.85 img/s**
* **Stage 3 (YOLO11s Fracture Localization):** Mean = **379.79 ms** | Median = **333.77 ms** | P95 = **563.15 ms** | Throughput = **2.63 img/s**
* **Total Pipeline Latency:** Mean = **452.66 ms** | Median = **469.22 ms** | P95 = **807.41 ms** | Throughput = **2.21 img/s**
* **Hardware Environment:** 13th Gen Intel(R) Core(TM) i5-1335U (10 Cores, 12 Logical Processors), 15.72 GB RAM, Windows 11 64-bit, PyTorch 2.13.0+cpu. Latency includes input resizing, tensor transformation, forward inference, and output postprocessing.

---

### Question 3: What are the exact training, validation and testing image counts for the 717-image YOLO11s localization dataset?

**Response:**
Forensic inspection of every individual image and label text file in `xray_all_model/fracatlas_yolo/` establishes the verified distribution:

| Split | Number of Images | Number of Labels | Fracture Instances | Image Percentage | Instance Percentage |
|---|---:|---:|---:|---:|---:|
| **Training** | **501** | **501** | **661** | 69.87% | 71.69% |
| **Validation** | **107** | **107** | **131** | 14.92% | 14.21% |
| **Testing** | **109** | **109** | **130** | 15.20% | 14.10% |
| **Total** | **717** | **717** | **922** | **100.0%** | **100.0%** |

* **Annotation Integrity:** There are **0 missing label files**, **0 empty annotation files**, **0 out-of-bound coordinates**, and **0 cross-split duplicates**.
* **Instance Breakdown:** 545 images contain 1 bounding box, 141 images contain 2 boxes, 29 images contain 3 boxes, and 2 images contain 4 boxes.

---

### Question 4: What are the actual CPU, GPU and RAM specifications used during ResNet-18 and ResNet-50 training?

**Response:**
Both ResNet-18 and ResNet-50 were trained **entirely on a CPU**. No GPU was utilized.

**Verified Specifications Comparison Table:**

| Specification | ResNet-18 (Body Part) | ResNet-50 (Fracture Classification) | Current System Verification |
|---|---|---|---|
| **CPU Model** | 13th Gen Intel(R) Core(TM) i5-1335U | 13th Gen Intel(R) Core(TM) i5-1335U | Verified (Intel64 Family 6 Model 186) |
| **Physical Cores / Threads** | 10 Cores / 12 Threads | 10 Cores / 12 Threads | 10 Cores (2 P-Cores + 8 E-Cores), 12 Threads |
| **Dedicated GPU** | None (CPU Execution) | None (CPU Execution) | None (`torch.cuda.is_available() == False`) |
| **GPU Memory** | N/A | N/A | N/A |
| **System RAM** | 15.72 GB (~16 GB) | 15.72 GB (~16 GB) | 15.72 GB Total Physical RAM |
| **Execution Device** | CPU (`torch.device("cpu")`) | CPU (`torch.device("cpu")`) | CPU |
| **Python Version** | 3.10.11 | 3.10.11 | 3.10.11 |
| **PyTorch Version** | 2.13.0+cpu | 2.13.0+cpu | 2.13.0+cpu (CPU-only distribution) |
| **CUDA Version** | N/A | N/A | N/A |
| **Training Duration** | ~12 minutes (10 epochs) | ~45 minutes (19 epochs) | Verified from history logs |

---

### Question 5: What failure cases and error propagation issues were identified?

**Response:**
Two primary failure mechanisms and one structural error propagation vulnerability were uncovered:

1. **Domain Shift Failure at Stage 1 (71.56% Error Rate on External Radiographs):**
   ResNet-18 was trained exclusively on UNIFESP DICOM radiographs with min-max windowing. When deployed in the integrated pipeline on FracAtlas JPEG radiographs, the model suffers acute domain shift, frequently predicting `Feet`, `Knee`, or `Chest` on hand and wrist radiographs.
2. **Cascading Failure from Stage 2 to Stage 3 (30 Missed Fractures):**
   In `app.py`, Stage 3 (YOLO) is gated behind Stage 2: `if fracture_result["is_fractured"]: predict_localization(...)`. On the 109 fractured test images, ResNet-50 produced **30 False Negatives**. Because of the cascading gate, **all 30 images were completely blocked from reaching YOLO11s**, causing an automatic 100% localization failure on those cases.
3. **Cross-Split Dataset Leakage in Data Preparation Scripts:**
   `prepare_fracatlas.py` and `prepare_fracatlas_yolo.py` applied different pseudorandom shuffling functions (`pandas.sample` vs `random.shuffle`) to partition the 717 fractured images. As a result, 71 of the 109 YOLO test images appeared in ResNet-50's training set, and 74 of the 109 FracAtlas test images appeared in YOLO's training set. Only **19 fractured images** were genuinely unseen by both models simultaneously.
