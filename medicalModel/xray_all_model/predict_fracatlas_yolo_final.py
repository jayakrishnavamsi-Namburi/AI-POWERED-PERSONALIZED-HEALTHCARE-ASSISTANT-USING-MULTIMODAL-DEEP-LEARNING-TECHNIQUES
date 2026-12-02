from pathlib import Path
from ultralytics import YOLO
from PIL import Image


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

OUTPUT_DIR = (
    BASE_DIR
    / "results"
    / "localization_predictions"
)


# ============================================================
# SETTINGS
# ============================================================

IMAGE_SIZE = 640

CONFIDENCE = 0.10

IOU_THRESHOLD = 0.50

# Maximum number of boxes shown
MAX_DETECTIONS = 3


# ============================================================
# CHECK MODEL
# ============================================================

if not MODEL_PATH.exists():

    raise FileNotFoundError(
        f"Model not found:\n{MODEL_PATH}"
    )


OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ============================================================
# LOAD MODEL
# ============================================================

print("=" * 70)
print("FRACATLAS MODEL 3 - FINAL LOCALIZATION")
print("=" * 70)

print(
    f"Model : {MODEL_PATH}"
)

print(
    f"Image size : {IMAGE_SIZE}"
)

print(
    f"Confidence : {CONFIDENCE}"
)

print(
    f"Max detections : {MAX_DETECTIONS}"
)

print("=" * 70)


model = YOLO(
    str(MODEL_PATH)
)


# ============================================================
# INPUT
# ============================================================

import sys


if len(sys.argv) < 2:

    print(
        "\nUsage:"
    )

    print(
        'python predict_fracatlas_yolo_final.py ".\\test_images\\hand.jpg"'
    )

    sys.exit(1)


image_path = Path(
    sys.argv[1]
)


if not image_path.exists():

    raise FileNotFoundError(
        f"Image not found:\n{image_path}"
    )


# ============================================================
# IMAGE
# ============================================================

image = Image.open(
    image_path
).convert("RGB")


print(
    f"\nImage : {image_path}"
)

print(
    f"Original size : {image.size}"
)


# ============================================================
# PREDICTION
# ============================================================

results = model.predict(

    source=str(image_path),

    imgsz=IMAGE_SIZE,

    conf=CONFIDENCE,

    iou=IOU_THRESHOLD,

    max_det=MAX_DETECTIONS,

    device="cpu",

    verbose=False

)


result = results[0]


# ============================================================
# PREDICTIONS
# ============================================================

predictions = []


if result.boxes is not None:

    for box in result.boxes:

        xyxy = (
            box.xyxy[0]
            .cpu()
            .numpy()
        )

        confidence = float(
            box.conf[0]
            .cpu()
            .item()
        )

        predictions.append(
            {
                "x1": float(xyxy[0]),
                "y1": float(xyxy[1]),
                "x2": float(xyxy[2]),
                "y2": float(xyxy[3]),
                "confidence": confidence
            }
        )


# ============================================================
# SORT BY CONFIDENCE
# ============================================================

predictions.sort(
    key=lambda x: x["confidence"],
    reverse=True
)


# ============================================================
# OUTPUT
# ============================================================

print("\nPrediction results:")

if len(predictions) == 0:

    print(
        "No fracture region detected."
    )

else:

    for index, prediction in enumerate(
        predictions,
        start=1
    ):

        print(
            f"\nDetection {index}"
        )

        print(
            "  Class      : fracture"
        )

        print(
            f"  Confidence : "
            f"{prediction['confidence'] * 100:.2f}%"
        )

        print(
            "  Bounding box:"
        )

        print(
            f"    x1 = "
            f"{prediction['x1']:.1f}"
        )

        print(
            f"    y1 = "
            f"{prediction['y1']:.1f}"
        )

        print(
            f"    x2 = "
            f"{prediction['x2']:.1f}"
        )

        print(
            f"    y2 = "
            f"{prediction['y2']:.1f}"
        )


# ============================================================
# SAVE ANNOTATED IMAGE
# ============================================================

annotated = result.plot(

    conf=True,

    labels=True,

    boxes=True,

    line_width=3

)


output_path = (
    OUTPUT_DIR
    / f"{image_path.stem}_final_localized.jpg"
)


Image.fromarray(
    annotated
).save(
    output_path,
    quality=95
)


# ============================================================
# FINAL
# ============================================================

print("\n" + "=" * 70)

print(
    "Annotated image saved:"
)

print(
    output_path
)

print("=" * 70)