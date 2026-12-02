# YOLO11s Dataset Distribution and Annotation Verification (717 Images)

**Dataset:** FracAtlas YOLO Fracture Localization Dataset  
**Configuration File:** `xray_all_model/fracatlas_yolo/data.yaml`  
**Preparation Script:** `xray_all_model/prepare_fracatlas_yolo.py`  
**Verification Date:** November 24, 2026  

---

## 1. Verified Dataset Distribution

Every single image file and bounding box text annotation was forensically verified across all splits:

| Split | Number of Images | Number of Labels | Fracture Instances | Percentage of Images | Percentage of Instances |
|---|---:|---:|---:|---:|---:|
| **Training** | **501** | **501** | **661** | 69.87% | 71.69% |
| **Validation** | **107** | **107** | **131** | 14.92% | 14.21% |
| **Testing** | **109** | **109** | **130** | 15.20% | 14.10% |
| **Total** | **717** | **717** | **922** | **100.0%** | **100.0%** |

---

## 2. Annotation Quality and Completeness

- **Image-Label Matching:** Exactly 717 images match 717 text label files by basename (0 missing labels, 0 orphan labels).
- **Empty Annotation Files:** **0** (Every single annotation file contains $\ge 1$ bounding box).
- **Invalid Bounding Boxes:** **0** (All coordinates are normalized within $(0, 1]$ with positive width and height).
- **Class Label:** Class `0` (`fracture`) is the sole detection target across all 922 instances.
- **Cross-Split Duplicates:** **0** (Train, Validation, and Test partitions have zero image overlap).

### Instance Frequency Breakdown per Image

| Split | 1 Box / Image | 2 Boxes / Image | 3 Boxes / Image | 4+ Boxes / Image | Total Images | Total Instances |
|---|---:|---:|---:|---:|---:|---:|
| **Train** | 370 images (370) | 104 images (208) | 25 images (75) | 2 images (8) | 501 | 661 |
| **Val** | 86 images (86) | 18 images (36) | 3 images (9) | 0 images (0) | 107 | 131 |
| **Test** | 89 images (89) | 19 images (38) | 1 image (3) | 0 images (0) | 109 | 130 |
| **Total** | **545 images** | **141 images** | **29 images** | **2 images** | **717** | **922** |

---

## 3. Training Configuration & Split Verification

- In `prepare_fracatlas_yolo.py`, all 717 fractured images from `FracAtlas/images/Fractured/` were collected, verified against PASCAL VOC XML annotations, shuffled with `random.seed(42)`, and split into 70% train (501), 15% val (107), and 15% test (109).
- In `data.yaml`:
  ```yaml
  path: G:/capstoreproject\medicalModel/xray_all_model/fracatlas_yolo
  train: images/train
  val: images/val
  test: images/test
  names:
    0: fracture
  ```
- Both training scripts (`train_fracatlas_yolo.py` and `train_fracatlas_yolo_v2.py`) ingested `data.yaml` pointing directly to these verified directories.
