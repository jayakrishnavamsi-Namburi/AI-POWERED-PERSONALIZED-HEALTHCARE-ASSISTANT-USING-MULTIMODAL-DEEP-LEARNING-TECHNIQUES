from pathlib import Path
from ultralytics import YOLO
import pandas as pd


# ============================================================
# PATHS
# ============================================================

BASE_DIR = Path(
    r"G:\capstoreproject\medicalModel\xray_all_model"
)

MODEL_PATH = (
    BASE_DIR
    / "runs"
    / "fracatlas_localization"
    / "yolo11n_fracatlas"
    / "weights"
    / "best.pt"
)

DATA_YAML = (
    BASE_DIR
    / "fracatlas_yolo"
    / "data.yaml"
)


# ============================================================
# SETTINGS
# ============================================================

IMAGE_SIZE = 640

CONFIDENCE_THRESHOLDS = [
    0.10,
    0.15,
    0.20,
    0.25,
    0.30,
    0.40,
    0.50,
]


# ============================================================
# CHECK FILES
# ============================================================

print("=" * 70)
print("FRACATLAS MODEL 3 - TEST SET EVALUATION")
print("=" * 70)

print(f"Model:")
print(MODEL_PATH)

print(f"\nDataset:")
print(DATA_YAML)

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"\nModel not found:\n{MODEL_PATH}"
    )

if not DATA_YAML.exists():
    raise FileNotFoundError(
        f"\nDataset YAML not found:\n{DATA_YAML}"
    )


# ============================================================
# LOAD MODEL
# ============================================================

print("\nLoading YOLO11n...")

model = YOLO(
    str(MODEL_PATH)
)


# ============================================================
# EVALUATE DIFFERENT CONFIDENCE THRESHOLDS
# ============================================================

results = []


for conf in CONFIDENCE_THRESHOLDS:

    print("\n" + "=" * 70)
    print(f"CONFIDENCE THRESHOLD: {conf}")
    print("=" * 70)

    metrics = model.val(

        data=str(DATA_YAML),

        split="test",

        imgsz=IMAGE_SIZE,

        conf=conf,

        iou=0.50,

        device="cpu",

        workers=0,

        verbose=False,

    )


    precision = float(metrics.box.mp)
    recall = float(metrics.box.mr)
    map50 = float(metrics.box.map50)
    map5095 = float(metrics.box.map)


    results.append({

        "confidence": conf,

        "precision": precision,

        "recall": recall,

        "mAP50": map50,

        "mAP50_95": map5095,

    })


    print(
        f"Precision : {precision:.4f}"
    )

    print(
        f"Recall    : {recall:.4f}"
    )

    print(
        f"mAP50     : {map50:.4f}"
    )

    print(
        f"mAP50-95  : {map5095:.4f}"
    )


# ============================================================
# CREATE DATAFRAME
# ============================================================

df = pd.DataFrame(results)


# ============================================================
# SAVE RESULTS
# ============================================================

RESULTS_DIR = (
    BASE_DIR
    / "results"
)

RESULTS_DIR.mkdir(
    parents=True,
    exist_ok=True
)


OUTPUT_FILE = (
    RESULTS_DIR
    / "fracatlas_yolo_test_threshold_results.csv"
)


df.to_csv(
    OUTPUT_FILE,
    index=False
)


# ============================================================
# FIND BEST THRESHOLDS
# ============================================================

best_map50 = df.loc[
    df["mAP50"].idxmax()
]

best_map5095 = df.loc[
    df["mAP50_95"].idxmax()
]

best_f1_row = df.copy()

best_f1_row["f1"] = (
    2
    * best_f1_row["precision"]
    * best_f1_row["recall"]
    /
    (
        best_f1_row["precision"]
        + best_f1_row["recall"]
        + 1e-8
    )
)

best_f1 = best_f1_row.loc[
    best_f1_row["f1"].idxmax()
]


# ============================================================
# FINAL SUMMARY
# ============================================================

print("\n\n")
print("=" * 70)
print("FINAL MODEL 3 TEST RESULTS")
print("=" * 70)

print("\nAll thresholds:")
print()

print(
    df.to_string(
        index=False,
        float_format=lambda x: f"{x:.4f}"
    )
)


print("\n" + "-" * 70)

print(
    f"Best mAP50 threshold : "
    f"{best_map50['confidence']:.2f}"
)

print(
    f"Best mAP50           : "
    f"{best_map50['mAP50']:.4f}"
)


print("\n" + "-" * 70)

print(
    f"Best mAP50-95 threshold : "
    f"{best_map5095['confidence']:.2f}"
)

print(
    f"Best mAP50-95           : "
    f"{best_map5095['mAP50_95']:.4f}"
)


print("\n" + "-" * 70)

print(
    f"Best F1 threshold : "
    f"{best_f1['confidence']:.2f}"
)

print(
    f"Best F1           : "
    f"{best_f1['f1']:.4f}"
)

print(
    f"Precision         : "
    f"{best_f1['precision']:.4f}"
)

print(
    f"Recall            : "
    f"{best_f1['recall']:.4f}"
)


print("\n" + "=" * 70)

print(
    f"Results saved to:\n{OUTPUT_FILE}"
)

print("=" * 70)