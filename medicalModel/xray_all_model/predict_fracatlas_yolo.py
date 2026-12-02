from ultralytics import YOLO
from pathlib import Path
import sys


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

OUTPUT_DIR = BASE_DIR / "results" / "localization_predictions"

OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ============================================================
# SETTINGS
# ============================================================

IMAGE_SIZE = 640

CONFIDENCE = 0.01

# CONFIDENCE = 0.10


# ============================================================
# CHECK MODEL
# ============================================================

if not MODEL_PATH.exists():

    raise FileNotFoundError(
        f"Model not found:\n{MODEL_PATH}"
    )


# ============================================================
# GET IMAGE
# ============================================================

if len(sys.argv) < 2:

    print(
        "Usage:"
    )

    print(
        'python predict_fracatlas_yolo.py ".\\test_images\\hand.jpg"'
    )

    sys.exit(1)


IMAGE_PATH = Path(sys.argv[1])


if not IMAGE_PATH.exists():

    raise FileNotFoundError(
        f"Image not found:\n{IMAGE_PATH}"
    )


# ============================================================
# LOAD MODEL
# ============================================================

print("=" * 70)
print("FRACATLAS FRACTURE LOCALIZATION")
print("=" * 70)

print(
    f"Model : {MODEL_PATH}"
)

print(
    f"Image : {IMAGE_PATH}"
)

print(
    f"Confidence threshold: {CONFIDENCE}"
)

print("=" * 70)


model = YOLO(
    str(MODEL_PATH)
)


# ============================================================
# PREDICT
# ============================================================

results = model.predict(

    source=str(IMAGE_PATH),

    imgsz=IMAGE_SIZE,

    conf=CONFIDENCE,

    device="cpu",

    save=False,

    verbose=False

)


# ============================================================
# PROCESS RESULT
# ============================================================

result = results[0]

boxes = result.boxes


print("\nPrediction results:")

if boxes is None or len(boxes) == 0:

    print(
        "No fracture region detected."
    )

else:

    print(
        f"Fracture regions detected: {len(boxes)}"
    )

    print()

    for i in range(len(boxes)):

        confidence = float(
            boxes.conf[i]
        )

        coordinates = boxes.xyxy[i].tolist()

        x1, y1, x2, y2 = coordinates

        print(
            f"Detection {i + 1}"
        )

        print(
            f"  Class      : fracture"
        )

        print(
            f"  Confidence : {confidence * 100:.2f}%"
        )

        print(
            f"  Bounding box:"
        )

        print(
            f"    x1 = {x1:.1f}"
        )

        print(
            f"    y1 = {y1:.1f}"
        )

        print(
            f"    x2 = {x2:.1f}"
        )

        print(
            f"    y2 = {y2:.1f}"
        )

        print()


# ============================================================
# SAVE ANNOTATED IMAGE
# ============================================================

annotated = result.plot()

output_path = (
    OUTPUT_DIR
    / f"{IMAGE_PATH.stem}_localized.jpg"
)

import cv2

cv2.imwrite(
    str(output_path),
    annotated
)


# ============================================================
# FINAL
# ============================================================

print("=" * 70)

print(
    "Annotated image saved:"
)

print(
    output_path
)

print("=" * 70)