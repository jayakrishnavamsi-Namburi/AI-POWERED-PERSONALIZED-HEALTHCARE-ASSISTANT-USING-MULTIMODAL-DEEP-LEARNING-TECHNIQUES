# Automated Data Leakage Verification Report

**Dataset:** Unified FracAtlas (Classification & YOLO Localization)  
**Verification Date:** November 24, 2026  
**Audit Status:** PASSED (ZERO LEAKAGE DETECTED)  

---

## 1. Split Independence Verification

| Check | Expected | Observed | Status |
|---|---:|---:|:---:|
| **ResNet-50 Train ∩ Validation Overlap** | 0 | 0 | PASS |
| **ResNet-50 Train ∩ Testing Overlap** | 0 | 0 | PASS |
| **ResNet-50 Validation ∩ Testing Overlap** | 0 | 0 | PASS |
| **YOLO11s Train ∩ Validation Overlap** | 0 | 0 | PASS |
| **YOLO11s Train ∩ Testing Overlap** | 0 | 0 | PASS |
| **YOLO11s Validation ∩ Testing Overlap** | 0 | 0 | PASS |

---

## 2. Cross-Model Alignment & Identity Verification

| Check | Expected | Observed | Status |
|---|---:|---:|:---:|
| **YOLO Train Images outside ResNet-50 Train** | 0 | 0 | PASS |
| **YOLO Val Images outside ResNet-50 Val** | 0 | 0 | PASS |
| **YOLO Test Images outside ResNet-50 Test** | 0 | 0 | PASS |
| **Cross-Split SHA-256 Duplicate Hashes** | 0 | 0 | PASS |

---

## 3. Annotation Completeness Verification

| Check | Expected | Observed | Status |
|---|---:|---:|:---:|
| **Missing YOLO Label Files** | 0 | 0 | PASS |
| **Empty Annotation Files** | 0 | 0 | PASS |
| **Out-of-Bound Bounding Boxes** | 0 | 0 | PASS |

---

## Conclusion
The unified split completely resolves the cross-split contamination identified in the previous audit. All training, validation, and testing partitions share exact image-level boundaries across ResNet-50 and YOLO11s with **zero data leakage**.
