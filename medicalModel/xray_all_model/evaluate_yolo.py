from pathlib import Path
from ultralytics import YOLO


# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = Path(
    r"G:\capstoreproject\medicalModel\xray_all_model"
)

# IMPORTANT:
# Change this to your YOLO11s best.pt if your actual model
# is stored somewhere else.
MODEL_PATH = (
    BASE_DIR
    / "runs"
    / "fracatlas_localization"
    / "yolo11s_1024_test"
    / "weights"
    / "best.pt"
)

DATASET_YAML = (
    BASE_DIR
    / "fracatlas_yolo"
    / "data.yaml"
)

IMAGE_SIZE = 1024


# ============================================================
# CHECK PATHS
# ============================================================

print("=" * 70)
print("YOLO11s FRACTURE LOCALIZATION EVALUATION")
print("=" * 70)

print()
print("Model:")
print(MODEL_PATH)

print()
print("Dataset YAML:")
print(DATASET_YAML)

print()
print("Image size:")
print(IMAGE_SIZE)

print("=" * 70)


if not MODEL_PATH.exists():

    raise FileNotFoundError(
        f"\nYOLO model not found:\n{MODEL_PATH}"
    )


if not DATASET_YAML.exists():

    raise FileNotFoundError(
        f"\nDataset YAML not found:\n{DATASET_YAML}"
    )


# ============================================================
# LOAD MODEL
# ============================================================

print()
print("Loading YOLO model...")

model = YOLO(
    str(MODEL_PATH)
)

print("Model loaded successfully.")


# ============================================================
# VALIDATION
# ============================================================

print()
print("=" * 70)
print("RUNNING TEST SET EVALUATION")
print("=" * 70)
print()

metrics = model.val(
    data=str(DATASET_YAML),
    split="test",
    imgsz=IMAGE_SIZE,
    device="cpu",
    verbose=True,
    plots=True
)


# ============================================================
# EXTRACT METRICS
# ============================================================

precision = float(
    metrics.box.mp
)

recall = float(
    metrics.box.mr
)

map50 = float(
    metrics.box.map50
)

map50_95 = float(
    metrics.box.map
)


# ============================================================
# PRINT RESULTS
# ============================================================

print()
print("=" * 70)
print("YOLO11s FRACTURE LOCALIZATION RESULTS")
print("=" * 70)
print()

print(
    f"Precision       : {precision:.4f}"
    f" ({precision * 100:.2f}%)"
)

print(
    f"Recall          : {recall:.4f}"
    f" ({recall * 100:.2f}%)"
)

print(
    f"mAP@50          : {map50:.4f}"
    f" ({map50 * 100:.2f}%)"
)

print(
    f"mAP@50-95       : {map50_95:.4f}"
    f" ({map50_95 * 100:.2f}%)"
)

print()


# ============================================================
# PER-CLASS RESULTS
# ============================================================

print("=" * 70)
print("PER-CLASS RESULTS")
print("=" * 70)
print()

if hasattr(metrics.box, "maps"):

    class_maps = metrics.box.maps

    for class_id, class_map in enumerate(class_maps):

        class_name = model.names.get(
            class_id,
            str(class_id)
        )

        print(
            f"{class_id:2d} "
            f"{class_name:<20} "
            f"mAP@50-95: {class_map:.4f}"
        )


# ============================================================
# RESULTS LOCATION
# ============================================================

print()
print("=" * 70)
print("EVALUATION COMPLETE")
print("=" * 70)
print()

print(
    "Ultralytics validation results are saved in the"
)

print(
    "runs/detect/ directory created by the validation process."
)

print()
print("=" * 70)