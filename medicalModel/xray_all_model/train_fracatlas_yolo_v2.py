from ultralytics import YOLO
from pathlib import Path


# ============================================================
# PATHS
# ============================================================

BASE_DIR = Path(
    r"G:\capstoreproject\medicalModel\xray_all_model"
)

DATA_YAML = (
    BASE_DIR
    / "fracatlas_yolo"
    / "data.yaml"
)


# ============================================================
# SETTINGS
# ============================================================

MODEL_NAME = "yolo11s.pt"

IMAGE_SIZE = 1024

EPOCHS = 10

BATCH_SIZE = 2

WORKERS = 0

PROJECT_DIR = (
    BASE_DIR
    / "runs"
    / "fracatlas_localization"
)

RUN_NAME = "yolo11s_1024_test"


# ============================================================
# CHECK DATASET
# ============================================================

if not DATA_YAML.exists():

    raise FileNotFoundError(
        f"Dataset YAML not found:\n{DATA_YAML}"
    )


print("=" * 70)
print("FRACATLAS MODEL 3 - IMPROVED LOCALIZATION TEST")
print("=" * 70)

print(f"Dataset : {DATA_YAML}")
print(f"Model   : {MODEL_NAME}")
print(f"Image   : {IMAGE_SIZE}")
print(f"Epochs  : {EPOCHS}")
print(f"Batch   : {BATCH_SIZE}")
print(f"Device  : CPU")

print("=" * 70)


# ============================================================
# LOAD MODEL
# ============================================================

model = YOLO(
    MODEL_NAME
)


# ============================================================
# TRAIN
# ============================================================

model.train(

    data=str(DATA_YAML),

    epochs=EPOCHS,

    imgsz=IMAGE_SIZE,

    batch=BATCH_SIZE,

    workers=WORKERS,

    device="cpu",

    project=str(PROJECT_DIR),

    name=RUN_NAME,

    pretrained=True,

    patience=10,

    verbose=True,

    # --------------------------------------------------------
    # X-ray appropriate augmentation
    # --------------------------------------------------------

    degrees=5.0,

    translate=0.03,

    scale=0.15,

    shear=0.0,

    perspective=0.0,

    fliplr=0.0,

    flipud=0.0,

    mosaic=0.3,

    mixup=0.0,

)


# ============================================================
# VALIDATE
# ============================================================

best_path = (
    PROJECT_DIR
    / RUN_NAME
    / "weights"
    / "best.pt"
)


print("\n" + "=" * 70)
print("VALIDATING IMPROVED MODEL")
print("=" * 70)

print(
    f"Best model:\n{best_path}"
)


best_model = YOLO(
    str(best_path)
)


metrics = best_model.val(

    data=str(DATA_YAML),

    split="val",

    imgsz=IMAGE_SIZE,

    batch=BATCH_SIZE,

    workers=WORKERS,

    device="cpu",

)


# ============================================================
# RESULTS
# ============================================================

print("\n" + "=" * 70)
print("MODEL 3 V2 RESULTS")
print("=" * 70)

print(
    f"mAP50     : {metrics.box.map50:.4f}"
)

print(
    f"mAP50-95  : {metrics.box.map:.4f}"
)

print(
    f"Precision : {metrics.box.mp:.4f}"
)

print(
    f"Recall    : {metrics.box.mr:.4f}"
)

print("\nBest model:")

print(best_path)

print("=" * 70)