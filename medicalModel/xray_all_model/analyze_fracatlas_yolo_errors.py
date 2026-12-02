from pathlib import Path
from ultralytics import YOLO
from PIL import Image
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

RESULTS_DIR = (
    BASE_DIR
    / "results"
)

OUTPUT_FILE = (
    RESULTS_DIR
    / "fracatlas_yolo_error_analysis.csv"
)


# ============================================================
# SETTINGS
# ============================================================

IMAGE_SIZE = 640

CONFIDENCE = 0.10

IOU_THRESHOLD = 0.50


# ============================================================
# CREATE RESULTS DIRECTORY
# ============================================================

RESULTS_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ============================================================
# LOAD MODEL
# ============================================================

print("=" * 70)
print("FRACATLAS YOLO11n - FULL TEST ERROR ANALYSIS")
print("=" * 70)

print(f"Model:")
print(MODEL_PATH)

print(f"\nConfidence threshold:")
print(CONFIDENCE)

print(f"\nIoU threshold:")
print(IOU_THRESHOLD)

print("=" * 70)


if not MODEL_PATH.exists():

    raise FileNotFoundError(
        f"Model not found:\n{MODEL_PATH}"
    )


model = YOLO(
    str(MODEL_PATH)
)


# ============================================================
# IOU FUNCTION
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
        max(
            0,
            box1[2] - box1[0]
        )
        *
        max(
            0,
            box1[3] - box1[1]
        )
    )


    area2 = (
        max(
            0,
            box2[2] - box2[0]
        )
        *
        max(
            0,
            box2[3] - box2[1]
        )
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
# LOAD GROUND TRUTH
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

        parts = line.strip().split()


        if len(parts) != 5:

            continue


        class_id = int(
            parts[0]
        )

        x_center = float(
            parts[1]
        )

        y_center = float(
            parts[2]
        )

        width = float(
            parts[3]
        )

        height = float(
            parts[4]
        )


        x1 = (
            x_center
            - width / 2
        ) * image_width


        y1 = (
            y_center
            - height / 2
        ) * image_height


        x2 = (
            x_center
            + width / 2
        ) * image_width


        y2 = (
            y_center
            + height / 2
        ) * image_height


        boxes.append(
            [
                x1,
                y1,
                x2,
                y2
            ]
        )


    return boxes


# ============================================================
# GET TEST IMAGES
# ============================================================

image_files = sorted(

    list(
        TEST_IMAGES_DIR.glob("*.jpg")
    )

    +

    list(
        TEST_IMAGES_DIR.glob("*.jpeg")
    )

    +

    list(
        TEST_IMAGES_DIR.glob("*.png")
    )

)


print(
    f"\nTest images found: "
    f"{len(image_files)}"
)


# ============================================================
# ANALYSIS
# ============================================================

rows = []


for index, image_path in enumerate(
    image_files,
    start=1
):

    print(
        f"[{index}/{len(image_files)}] "
        f"{image_path.name}"
    )


    # --------------------------------------------------------
    # IMAGE SIZE
    # --------------------------------------------------------

    image = Image.open(
        image_path
    )

    width, height = image.size


    # --------------------------------------------------------
    # GROUND TRUTH
    # --------------------------------------------------------

    label_path = (
        TEST_LABELS_DIR
        / f"{image_path.stem}.txt"
    )


    gt_boxes = load_ground_truth(

        label_path,

        width,

        height

    )


    # --------------------------------------------------------
    # PREDICTIONS
    # --------------------------------------------------------

    results = model.predict(

        source=str(image_path),

        imgsz=IMAGE_SIZE,

        conf=CONFIDENCE,

        iou=IOU_THRESHOLD,

        device="cpu",

        verbose=False

    )


    result = results[0]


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
                    "box": [
                        float(xyxy[0]),
                        float(xyxy[1]),
                        float(xyxy[2]),
                        float(xyxy[3])
                    ],
                    "confidence": confidence
                }
            )


    # --------------------------------------------------------
    # MATCH PREDICTIONS TO GT
    # --------------------------------------------------------

    matched_gt = set()

    matches = []


    for prediction in predictions:

        best_iou = 0.0

        best_gt = None


        for gt_index, gt_box in enumerate(
            gt_boxes
        ):

            if gt_index in matched_gt:

                continue


            iou = calculate_iou(

                prediction["box"],

                gt_box

            )


            if iou > best_iou:

                best_iou = iou

                best_gt = gt_index


        if (
            best_gt is not None
            and best_iou >= IOU_THRESHOLD
        ):

            matched_gt.add(
                best_gt
            )

            matches.append(
                best_iou
            )


    # --------------------------------------------------------
    # STATUS
    # --------------------------------------------------------

    gt_count = len(
        gt_boxes
    )

    prediction_count = len(
        predictions
    )

    matched_count = len(
        matches
    )


    if gt_count == 0:

        if prediction_count == 0:

            status = "TRUE NEGATIVE"

        else:

            status = "FALSE POSITIVE"


    elif matched_count == 0:

        status = "MISSED FRACTURE"


    elif matched_count < gt_count:

        status = "PARTIAL DETECTION"


    elif prediction_count > gt_count:

        status = "DETECTED + EXTRA"


    else:

        status = "GOOD DETECTION"


    # --------------------------------------------------------
    # BEST IOU
    # --------------------------------------------------------

    if matches:

        best_iou = max(
            matches
        )

    else:

        best_iou = 0.0


    # --------------------------------------------------------
    # BEST CONFIDENCE
    # --------------------------------------------------------

    if predictions:

        best_confidence = max(

            p["confidence"]

            for p in predictions

        )

    else:

        best_confidence = 0.0


    # --------------------------------------------------------
    # SAVE ROW
    # --------------------------------------------------------

    rows.append(

        {
            "image": image_path.name,

            "ground_truth_boxes":
                gt_count,

            "predicted_boxes":
                prediction_count,

            "matched_boxes":
                matched_count,

            "best_iou":
                best_iou,

            "best_prediction_confidence":
                best_confidence,

            "status":
                status
        }

    )


# ============================================================
# DATAFRAME
# ============================================================

df = pd.DataFrame(
    rows
)


# ============================================================
# SAVE CSV
# ============================================================

df.to_csv(
    OUTPUT_FILE,
    index=False
)


# ============================================================
# SUMMARY
# ============================================================

print("\n")
print("=" * 70)
print("FULL TEST ERROR ANALYSIS")
print("=" * 70)


print(
    f"Images analyzed : "
    f"{len(df)}"
)


print(
    f"Ground-truth boxes : "
    f"{df['ground_truth_boxes'].sum()}"
)


print(
    f"Predicted boxes : "
    f"{df['predicted_boxes'].sum()}"
)


print(
    f"Matched boxes : "
    f"{df['matched_boxes'].sum()}"
)


print("\nStatus counts:")

status_counts = (
    df["status"]
    .value_counts()
)


for status, count in status_counts.items():

    print(
        f"  {status:<25} : {count}"
    )


# ============================================================
# MATCH RATE
# ============================================================

total_gt = (
    df["ground_truth_boxes"]
    .sum()
)

total_matched = (
    df["matched_boxes"]
    .sum()
)


if total_gt > 0:

    match_rate = (
        total_matched
        / total_gt
        * 100
    )

else:

    match_rate = 0.0


print(
    f"\nApproximate box match rate : "
    f"{match_rate:.2f}%"
)


# ============================================================
# WORST IMAGES
# ============================================================

print("\n")
print("=" * 70)
print("MISSED FRACTURE IMAGES")
print("=" * 70)


missed = df[
    df["status"] == "MISSED FRACTURE"
]


if len(missed) == 0:

    print("None!")


else:

    print(
        missed[
            [
                "image",
                "ground_truth_boxes",
                "predicted_boxes",
                "best_prediction_confidence"
            ]
        ].to_string(
            index=False
        )
    )


# ============================================================
# PARTIAL DETECTIONS
# ============================================================

print("\n")
print("=" * 70)
print("PARTIAL DETECTIONS")
print("=" * 70)


partial = df[
    df["status"] == "PARTIAL DETECTION"
]


if len(partial) == 0:

    print("None!")


else:

    print(
        partial[
            [
                "image",
                "ground_truth_boxes",
                "predicted_boxes",
                "matched_boxes",
                "best_iou"
            ]
        ].to_string(
            index=False
        )
    )


# ============================================================
# EXTRA DETECTIONS
# ============================================================

print("\n")
print("=" * 70)
print("DETECTED + EXTRA")
print("=" * 70)


extra = df[
    df["status"] == "DETECTED + EXTRA"
]


if len(extra) == 0:

    print("None!")


else:

    print(
        extra[
            [
                "image",
                "ground_truth_boxes",
                "predicted_boxes",
                "matched_boxes",
                "best_iou"
            ]
        ].to_string(
            index=False
        )
    )


# ============================================================
# FINAL
# ============================================================

print("\n")
print("=" * 70)

print(
    "Analysis saved to:"
)

print(
    OUTPUT_FILE
)

print("=" * 70)