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

MODEL_NAME = "yolo11n.pt"

IMAGE_SIZE = 640

EPOCHS = 50

BATCH_SIZE = 8

WORKERS = 0

PROJECT_DIR = (
    BASE_DIR
    / "runs"
    / "fracatlas_localization"
)

RUN_NAME = "yolo11n_fracatlas"


# ============================================================
# CHECK DATASET
# ============================================================

if not DATA_YAML.exists():

    raise FileNotFoundError(
        f"data.yaml not found:\n{DATA_YAML}"
    )


print("=" * 70)
print("FRACATLAS FRACTURE LOCALIZATION - YOLO")
print("=" * 70)

print(f"Dataset : {DATA_YAML}")
print(f"Model   : {MODEL_NAME}")
print(f"Image   : {IMAGE_SIZE}")
print(f"Epochs  : {EPOCHS}")
print(f"Batch   : {BATCH_SIZE}")
print(f"Workers : {WORKERS}")

print("=" * 70)


# ============================================================
# LOAD MODEL
# ============================================================

model = YOLO(MODEL_NAME)


# ============================================================
# TRAIN
# ============================================================

results = model.train(

    data=str(DATA_YAML),

    epochs=EPOCHS,

    imgsz=IMAGE_SIZE,

    batch=BATCH_SIZE,

    workers=WORKERS,

    project=str(PROJECT_DIR),

    name=RUN_NAME,

    pretrained=True,

    patience=10,

    device="cpu",

    verbose=True,

    # Medical X-ray augmentation
    degrees=5.0,

    translate=0.05,

    scale=0.20,

    shear=0.0,

    perspective=0.0,

    fliplr=0.0,

    flipud=0.0,

    mosaic=0.5,

    mixup=0.0,

)


# ============================================================
# VALIDATION
# ============================================================

print("\n" + "=" * 70)
print("VALIDATING BEST MODEL")
print("=" * 70)

best_model_path = (
    PROJECT_DIR
    / RUN_NAME
    / "weights"
    / "best.pt"
)

print(
    f"Best model: {best_model_path}"
)


best_model = YOLO(
    str(best_model_path)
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
# PRINT RESULTS
# ============================================================

print("\n" + "=" * 70)
print("MODEL 3 VALIDATION RESULTS")
print("=" * 70)

try:

    print(
        f"mAP50     : "
        f"{metrics.box.map50:.4f}"
    )

    print(
        f"mAP50-95  : "
        f"{metrics.box.map:.4f}"
    )

    print(
        f"Precision : "
        f"{metrics.box.mp:.4f}"
    )

    print(
        f"Recall    : "
        f"{metrics.box.mr:.4f}"
    )

except Exception as e:

    print(
        "Could not read all metrics:",
        e
    )


print("\nTraining complete.")

print(
    f"\nBest model saved at:\n"
    f"{best_model_path}"
)

print("=" * 70)