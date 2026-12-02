import os
import shutil
import random
import xml.etree.ElementTree as ET
import pandas as pd
from pathlib import Path


# ============================================================
# PATHS
# ============================================================

BASE_DIR = Path(r"G:\capstoreproject\medicalModel\xray_all_model")

FRACATLAS_DIR = (
    BASE_DIR
    / "fracatlas"
    / "extracted"
    / "FracAtlas"
)

IMAGE_DIR = FRACATLAS_DIR / "images"

ANNOTATION_DIR = (
    FRACATLAS_DIR
    / "Annotations"
    / "PASCAL VOC"
)

OUTPUT_DIR = BASE_DIR / "fracatlas_yolo"


# ============================================================
# SETTINGS
# ============================================================

RANDOM_SEED = 42

TRAIN_RATIO = 0.70
VAL_RATIO = 0.15
TEST_RATIO = 0.15

CLASS_NAME = "fractured"
CLASS_ID = 0


# ============================================================
# RANDOM SEED
# ============================================================

random.seed(RANDOM_SEED)


# ============================================================
# CREATE DIRECTORIES
# ============================================================

for split in ["train", "val", "test"]:

    (OUTPUT_DIR / "images" / split).mkdir(
        parents=True,
        exist_ok=True
    )

    (OUTPUT_DIR / "labels" / split).mkdir(
        parents=True,
        exist_ok=True
    )


# ============================================================
# FIND FRACTURED IMAGES
# ============================================================

fractured_dir = IMAGE_DIR / "Fractured"

if not fractured_dir.exists():
    raise FileNotFoundError(
        f"Fractured image directory not found:\n{fractured_dir}"
    )


image_files = sorted(
    list(fractured_dir.glob("*.jpg"))
    + list(fractured_dir.glob("*.jpeg"))
    + list(fractured_dir.glob("*.png"))
)


print("=" * 60)
print("FRACATLAS YOLO DATASET PREPARATION")
print("=" * 60)

print(f"FracAtlas directory : {FRACATLAS_DIR}")
print(f"Image directory     : {fractured_dir}")
print(f"Annotation directory: {ANNOTATION_DIR}")

print(f"\nFractured images found: {len(image_files)}")


# ============================================================
# CHECK ANNOTATIONS
# ============================================================

valid_samples = []

missing_xml = 0
no_boxes = 0

for image_path in image_files:

    image_id = image_path.stem

    xml_path = ANNOTATION_DIR / f"{image_id}.xml"

    if not xml_path.exists():

        missing_xml += 1
        continue

    try:

        tree = ET.parse(xml_path)
        root = tree.getroot()

        boxes = []

        for obj in root.findall("object"):

            name = obj.find("name")

            if name is None:
                continue

            class_name = name.text.strip().lower()

            if class_name != CLASS_NAME:
                continue

            bbox = obj.find("bndbox")

            if bbox is None:
                continue

            xmin = float(bbox.find("xmin").text)
            ymin = float(bbox.find("ymin").text)
            xmax = float(bbox.find("xmax").text)
            ymax = float(bbox.find("ymax").text)

            boxes.append(
                (xmin, ymin, xmax, ymax)
            )

        if len(boxes) == 0:

            no_boxes += 1
            continue

        valid_samples.append(
            {
                "image": image_path,
                "xml": xml_path,
                "boxes": boxes,
            }
        )

    except Exception as e:

        print(
            f"ERROR reading {xml_path.name}: {e}"
        )


print("\nAnnotation check:")
print(f"Valid images with boxes: {len(valid_samples)}")
print(f"Missing XML            : {missing_xml}")
print(f"No fracture boxes      : {no_boxes}")


# ============================================================
# SHUFFLE
# ============================================================

random.shuffle(valid_samples)


# ============================================================
# SPLIT
# ============================================================

total = len(valid_samples)

train_end = int(total * TRAIN_RATIO)

val_end = train_end + int(total * VAL_RATIO)

train_samples = valid_samples[:train_end]

val_samples = valid_samples[train_end:val_end]

test_samples = valid_samples[val_end:]


print("\nDataset split:")

print(f"Train: {len(train_samples)}")
print(f"Val  : {len(val_samples)}")
print(f"Test : {len(test_samples)}")


# ============================================================
# IMAGE SIZE FUNCTION
# ============================================================

from PIL import Image


def get_image_size(image_path):

    with Image.open(image_path) as image:

        width, height = image.size

    return width, height


# ============================================================
# CONVERT BOX TO YOLO FORMAT
# ============================================================

def convert_to_yolo(
    xmin,
    ymin,
    xmax,
    ymax,
    image_width,
    image_height
):

    # Center coordinates
    x_center = (xmin + xmax) / 2.0
    y_center = (ymin + ymax) / 2.0

    # Box dimensions
    box_width = xmax - xmin
    box_height = ymax - ymin

    # Normalize
    x_center /= image_width
    y_center /= image_height

    box_width /= image_width
    box_height /= image_height

    return (
        x_center,
        y_center,
        box_width,
        box_height
    )


# ============================================================
# PROCESS SPLIT
# ============================================================

def process_split(samples, split_name):

    print(
        f"\nProcessing {split_name}..."
    )

    total_boxes = 0

    for sample in samples:

        image_path = sample["image"]

        boxes = sample["boxes"]

        image_width, image_height = get_image_size(
            image_path
        )

        # Destination image
        destination_image = (
            OUTPUT_DIR
            / "images"
            / split_name
            / image_path.name
        )

        shutil.copy2(
            image_path,
            destination_image
        )

        # YOLO label
        label_path = (
            OUTPUT_DIR
            / "labels"
            / split_name
            / f"{image_path.stem}.txt"
        )

        with open(
            label_path,
            "w"
        ) as f:

            for box in boxes:

                xmin, ymin, xmax, ymax = box

                # Safety correction
                xmin = max(
                    0,
                    min(xmin, image_width)
                )

                xmax = max(
                    0,
                    min(xmax, image_width)
                )

                ymin = max(
                    0,
                    min(ymin, image_height)
                )

                ymax = max(
                    0,
                    min(ymax, image_height)
                )

                if xmax <= xmin:
                    continue

                if ymax <= ymin:
                    continue

                (
                    x_center,
                    y_center,
                    box_width,
                    box_height
                ) = convert_to_yolo(
                    xmin,
                    ymin,
                    xmax,
                    ymax,
                    image_width,
                    image_height
                )

                f.write(
                    f"{CLASS_ID} "
                    f"{x_center:.6f} "
                    f"{y_center:.6f} "
                    f"{box_width:.6f} "
                    f"{box_height:.6f}\n"
                )

                total_boxes += 1

    print(
        f"{split_name}: {len(samples)} images, "
        f"{total_boxes} boxes"
    )


# ============================================================
# PROCESS ALL SPLITS
# ============================================================

process_split(
    train_samples,
    "train"
)

process_split(
    val_samples,
    "val"
)

process_split(
    test_samples,
    "test"
)


# ============================================================
# CREATE DATASET YAML
# ============================================================

yaml_path = OUTPUT_DIR / "data.yaml"

yaml_content = f"""path: {OUTPUT_DIR.as_posix()}
train: images/train
val: images/val
test: images/test

names:
  0: fracture
"""

with open(
    yaml_path,
    "w"
) as f:

    f.write(yaml_content)


# ============================================================
# SAVE SPLIT INFORMATION
# ============================================================

split_rows = []

for split_name, samples in [
    ("train", train_samples),
    ("val", val_samples),
    ("test", test_samples),
]:

    for sample in samples:

        split_rows.append(
            {
                "image_id": sample["image"].stem,
                "split": split_name,
                "image_path": str(sample["image"]),
                "xml_path": str(sample["xml"]),
                "fracture_count": len(sample["boxes"]),
            }
        )


split_df = pd.DataFrame(split_rows)

split_csv = OUTPUT_DIR / "split_metadata.csv"

split_df.to_csv(
    split_csv,
    index=False
)


# ============================================================
# FINAL SUMMARY
# ============================================================

print("\n" + "=" * 60)
print("DATASET PREPARATION COMPLETE")
print("=" * 60)

print(f"Output directory:")
print(OUTPUT_DIR)

print("\nCreated:")

print(
    f"  images/train : "
    f"{len(train_samples)}"
)

print(
    f"  images/val   : "
    f"{len(val_samples)}"
)

print(
    f"  images/test  : "
    f"{len(test_samples)}"
)

print(
    f"\nYAML file: {yaml_path}"
)

print(
    f"Metadata : {split_csv}"
)

print("=" * 60)