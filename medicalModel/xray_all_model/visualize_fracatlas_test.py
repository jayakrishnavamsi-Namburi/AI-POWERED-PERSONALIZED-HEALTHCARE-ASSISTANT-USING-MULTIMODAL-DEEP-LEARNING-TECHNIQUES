from pathlib import Path
from ultralytics import YOLO
from PIL import Image, ImageDraw, ImageFont
import random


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

TEST_IMAGES_DIR = (
    BASE_DIR
    / "fracatlas_yolo"
    / "images"
    / "test"
)

TEST_LABELS_DIR = (
    BASE_DIR
    / "fracatlas_yolo"
    / "labels"
    / "test"
)

OUTPUT_DIR = (
    BASE_DIR
    / "results"
    / "fracatlas_test_visualizations"
)


# ============================================================
# SETTINGS
# ============================================================

IMAGE_SIZE = 640

# Use the best threshold found from the test evaluation.
CONFIDENCE = 0.10

IOU_THRESHOLD = 0.50

# Number of images to visualize
NUM_IMAGES = 20

# Fixed seed so we get the same images every time
RANDOM_SEED = 42


# ============================================================
# SETUP
# ============================================================

OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True
)

random.seed(RANDOM_SEED)


# ============================================================
# CHECK FILES
# ============================================================

print("=" * 70)
print("FRACATLAS MODEL 3 - TEST SET VISUALIZATION")
print("=" * 70)

print(f"Model:")
print(MODEL_PATH)

print(f"\nTest images:")
print(TEST_IMAGES_DIR)

print(f"\nTest labels:")
print(TEST_LABELS_DIR)

print(f"\nConfidence:")
print(CONFIDENCE)

print("=" * 70)


if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Model not found:\n{MODEL_PATH}"
    )

if not TEST_IMAGES_DIR.exists():
    raise FileNotFoundError(
        f"Test image directory not found:\n{TEST_IMAGES_DIR}"
    )

if not TEST_LABELS_DIR.exists():
    raise FileNotFoundError(
        f"Test label directory not found:\n{TEST_LABELS_DIR}"
    )


# ============================================================
# LOAD MODEL
# ============================================================

print("\nLoading YOLO11n...")

model = YOLO(
    str(MODEL_PATH)
)


# ============================================================
# GET TEST IMAGES
# ============================================================

image_files = sorted(
    list(TEST_IMAGES_DIR.glob("*.jpg"))
    + list(TEST_IMAGES_DIR.glob("*.jpeg"))
    + list(TEST_IMAGES_DIR.glob("*.png"))
)

print(
    f"\nFound {len(image_files)} test images."
)


# ============================================================
# SELECT IMAGES
# ============================================================

if len(image_files) <= NUM_IMAGES:

    selected_images = image_files

else:

    selected_images = random.sample(
        image_files,
        NUM_IMAGES
    )

selected_images = sorted(
    selected_images
)


print(
    f"Visualizing {len(selected_images)} images."
)


# ============================================================
# FONT
# ============================================================

try:

    font = ImageFont.truetype(
        "arial.ttf",
        24
    )

except:

    font = ImageFont.load_default()


# ============================================================
# HELPER: LOAD GROUND TRUTH
# ============================================================

def load_ground_truth(
    label_path,
    image_width,
    image_height
):

    boxes = []

    if not label_path.exists():

        return boxes

    with open(
        label_path,
        "r",
        encoding="utf-8"
    ) as f:

        lines = f.readlines()


    for line in lines:

        line = line.strip()

        if not line:
            continue

        parts = line.split()

        if len(parts) != 5:
            continue


        class_id = int(parts[0])

        x_center = float(parts[1])
        y_center = float(parts[2])
        width = float(parts[3])
        height = float(parts[4])


        # YOLO normalized coordinates
        x1 = (
            x_center - width / 2
        ) * image_width

        y1 = (
            y_center - height / 2
        ) * image_height

        x2 = (
            x_center + width / 2
        ) * image_width

        y2 = (
            y_center + height / 2
        ) * image_height


        boxes.append(
            {
                "class_id": class_id,
                "x1": x1,
                "y1": y1,
                "x2": x2,
                "y2": y2,
            }
        )


    return boxes


# ============================================================
# HELPER: IOU
# ============================================================

def calculate_iou(
    box1,
    box2
):

    x1 = max(
        box1[0],
        box2[0]
    )

    y1 = max(
        box1[1],
        box2[1]
    )

    x2 = min(
        box1[2],
        box2[2]
    )

    y2 = min(
        box1[3],
        box2[3]
    )


    intersection_width = max(
        0,
        x2 - x1
    )

    intersection_height = max(
        0,
        y2 - y1
    )


    intersection = (
        intersection_width
        * intersection_height
    )


    area1 = (
        max(0, box1[2] - box1[0])
        * max(0, box1[3] - box1[1])
    )

    area2 = (
        max(0, box2[2] - box2[0])
        * max(0, box2[3] - box2[1])
    )


    union = (
        area1
        + area2
        - intersection
    )


    if union <= 0:
        return 0.0


    return intersection / union


# ============================================================
# STATISTICS
# ============================================================

total_gt_boxes = 0
total_predictions = 0
matched_predictions = 0

image_results = []


# ============================================================
# PROCESS EACH IMAGE
# ============================================================

for index, image_path in enumerate(
    selected_images,
    start=1
):

    print(
        f"\n[{index}/{len(selected_images)}] "
        f"{image_path.name}"
    )


    # --------------------------------------------------------
    # Open image
    # --------------------------------------------------------

    image = Image.open(
        image_path
    ).convert("RGB")

    image_width, image_height = image.size


    # --------------------------------------------------------
    # Ground truth
    # --------------------------------------------------------

    label_path = (
        TEST_LABELS_DIR
        / f"{image_path.stem}.txt"
    )


    gt_boxes = load_ground_truth(
        label_path,
        image_width,
        image_height
    )


    total_gt_boxes += len(
        gt_boxes
    )


    # --------------------------------------------------------
    # YOLO prediction
    # --------------------------------------------------------

    results = model.predict(

        source=str(image_path),

        imgsz=IMAGE_SIZE,

        conf=CONFIDENCE,

        iou=IOU_THRESHOLD,

        device="cpu",

        verbose=False,

    )


    result = results[0]


    predicted_boxes = []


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

            predicted_boxes.append(
                {
                    "x1": float(xyxy[0]),
                    "y1": float(xyxy[1]),
                    "x2": float(xyxy[2]),
                    "y2": float(xyxy[3]),
                    "confidence": confidence,
                }
            )


    total_predictions += len(
        predicted_boxes
    )


    # --------------------------------------------------------
    # Match predictions to GT
    # --------------------------------------------------------

    matched_gt = set()

    matches = []


    for pred_index, pred in enumerate(
        predicted_boxes
    ):

        pred_box = [
            pred["x1"],
            pred["y1"],
            pred["x2"],
            pred["y2"],
        ]


        best_iou = 0.0
        best_gt_index = None


        for gt_index, gt in enumerate(
            gt_boxes
        ):

            if gt_index in matched_gt:
                continue


            gt_box = [
                gt["x1"],
                gt["y1"],
                gt["x2"],
                gt["y2"],
            ]


            iou = calculate_iou(
                pred_box,
                gt_box
            )


            if iou > best_iou:

                best_iou = iou

                best_gt_index = gt_index


        if (
            best_gt_index is not None
            and best_iou >= IOU_THRESHOLD
        ):

            matched_gt.add(
                best_gt_index
            )

            matched_predictions += 1

            matches.append(
                {
                    "pred_index": pred_index,
                    "gt_index": best_gt_index,
                    "iou": best_iou,
                }
            )


    # --------------------------------------------------------
    # Determine image status
    # --------------------------------------------------------

    if len(gt_boxes) == 0:

        if len(predicted_boxes) == 0:

            status = "TRUE NEGATIVE"

        else:

            status = "FALSE POSITIVE"

    else:

        if len(matches) == len(gt_boxes):

            if len(predicted_boxes) == len(
                gt_boxes
            ):

                status = "GOOD DETECTION"

            else:

                status = "DETECTED + EXTRA"

        elif len(matches) > 0:

            status = "PARTIAL DETECTION"

        else:

            status = "MISSED FRACTURE"


    print(
        f"  Ground truth boxes : {len(gt_boxes)}"
    )

    print(
        f"  Predictions         : {len(predicted_boxes)}"
    )

    print(
        f"  Matched             : {len(matches)}"
    )

    print(
        f"  Status              : {status}"
    )


    # --------------------------------------------------------
    # Draw image
    # --------------------------------------------------------

    draw = ImageDraw.Draw(
        image
    )


    # --------------------------------------------------------
    # Draw ground-truth boxes
    # --------------------------------------------------------

    for gt_index, gt in enumerate(
        gt_boxes
    ):

        draw.rectangle(

            [
                gt["x1"],
                gt["y1"],
                gt["x2"],
                gt["y2"],
            ],

            outline="green",

            width=5,

        )


        draw.text(

            (
                gt["x1"],
                max(
                    0,
                    gt["y1"] - 28
                )
            ),

            "GROUND TRUTH",

            fill="green",

            font=font,

        )


    # --------------------------------------------------------
    # Draw predicted boxes
    # --------------------------------------------------------

    for pred_index, pred in enumerate(
        predicted_boxes
    ):

        draw.rectangle(

            [
                pred["x1"],
                pred["y1"],
                pred["x2"],
                pred["y2"],
            ],

            outline="red",

            width=5,

        )


        label = (
            f"PRED "
            f"{pred['confidence'] * 100:.1f}%"
        )


        draw.text(

            (
                pred["x1"],
                pred["y2"]
            ),

            label,

            fill="red",

            font=font,

        )


    # --------------------------------------------------------
    # Header
    # --------------------------------------------------------

    header_text = (
        f"{status} | "
        f"GT: {len(gt_boxes)} | "
        f"Pred: {len(predicted_boxes)}"
    )


    # Add header background
    draw.rectangle(

        [
            0,
            0,
            image_width,
            45
        ],

        fill="black",

    )


    draw.text(

        (
            10,
            10
        ),

        header_text,

        fill="white",

        font=font,

    )


    # --------------------------------------------------------
    # Save
    # --------------------------------------------------------

    output_path = (
        OUTPUT_DIR
        / f"{image_path.stem}_comparison.jpg"
    )


    image.save(
        output_path,
        quality=95
    )


    image_results.append(
        {
            "image": image_path.name,
            "ground_truth": len(gt_boxes),
            "predictions": len(predicted_boxes),
            "matched": len(matches),
            "status": status,
        }
    )


# ============================================================
# FINAL STATISTICS
# ============================================================

print("\n")
print("=" * 70)
print("VISUALIZATION SUMMARY")
print("=" * 70)

print(
    f"Images processed      : "
    f"{len(selected_images)}"
)

print(
    f"Ground-truth boxes    : "
    f"{total_gt_boxes}"
)

print(
    f"Predicted boxes       : "
    f"{total_predictions}"
)

print(
    f"Matched boxes         : "
    f"{matched_predictions}"
)


if total_gt_boxes > 0:

    detection_rate = (
        matched_predictions
        / total_gt_boxes
    )

else:

    detection_rate = 0.0


print(
    f"Approx. matched rate  : "
    f"{detection_rate * 100:.2f}%"
)


# ============================================================
# STATUS COUNTS
# ============================================================

status_counts = {}


for item in image_results:

    status = item["status"]

    status_counts[status] = (
        status_counts.get(
            status,
            0
        )
        + 1
    )


print("\nImage status:")

for status, count in status_counts.items():

    print(
        f"  {status:<20} : {count}"
    )


# ============================================================
# OUTPUT
# ============================================================

print("\n" + "=" * 70)

print(
    "Visualization images saved to:"
)

print(
    OUTPUT_DIR
)

print("=" * 70)