import os
import shutil
import random
import pandas as pd
import xml.etree.ElementTree as ET
from pathlib import Path

SOURCE = Path(r".\fracatlas\extracted\FracAtlas")
IMAGE_DIR = SOURCE / "images"
ANNOTATION_DIR = SOURCE / "Annotations" / "PASCAL VOC"

OUTPUT = Path(r".\fracatlas\prepared")

TRAIN_RATIO = 0.70
VAL_RATIO = 0.15
TEST_RATIO = 0.15

SEED = 42

random.seed(SEED)

print("=" * 60)
print("FracAtlas Dataset Preparation")
print("=" * 60)

csv_path = SOURCE / "dataset.csv"

if not csv_path.exists():
    raise FileNotFoundError(f"dataset.csv not found: {csv_path}")

df = pd.read_csv(csv_path)

print(f"CSV images: {len(df)}")

def find_image(image_id):
    fractured = IMAGE_DIR / "Fractured" / image_id
    non_fractured = IMAGE_DIR / "Non_fractured" / image_id

    if fractured.exists():
        return fractured

    if non_fractured.exists():
        return non_fractured

    return None

def get_body_part(row):
    parts = []

    if row["hand"] == 1:
        parts.append("hand")

    if row["leg"] == 1:
        parts.append("leg")

    if row["hip"] == 1:
        parts.append("hip")

    if row["shoulder"] == 1:
        parts.append("shoulder")

    if row["mixed"] == 1:
        parts.append("mixed")

    return "|".join(parts)

records = []

missing_images = 0
missing_xml = 0
total_boxes = 0

for _, row in df.iterrows():

    image_id = row["image_id"]

    image_path = find_image(image_id)

    if image_path is None:
        missing_images += 1
        continue

    xml_path = ANNOTATION_DIR / image_id.replace(".jpg", ".xml")

    boxes = []

    if xml_path.exists():

        try:
            root = ET.parse(xml_path).getroot()

            for obj in root.findall("object"):

                name = obj.findtext("name", default="unknown")

                bbox = obj.find("bndbox")

                if bbox is not None:

                    xmin = int(float(bbox.findtext("xmin")))
                    ymin = int(float(bbox.findtext("ymin")))
                    xmax = int(float(bbox.findtext("xmax")))
                    ymax = int(float(bbox.findtext("ymax")))

                    boxes.append({
                        "label": name,
                        "xmin": xmin,
                        "ymin": ymin,
                        "xmax": xmax,
                        "ymax": ymax
                    })

        except Exception as e:
            print(f"XML error: {image_id} -> {e}")

    else:
        if row["fractured"] == 1:
            missing_xml += 1

    total_boxes += len(boxes)

    record = {
        "image_id": image_id,
        "image_path": str(image_path),
        "body_part": get_body_part(row),
        "hand": int(row["hand"]),
        "leg": int(row["leg"]),
        "hip": int(row["hip"]),
        "shoulder": int(row["shoulder"]),
        "mixed": int(row["mixed"]),
        "fractured": int(row["fractured"]),
        "fracture_count": int(row["fracture_count"]),
        "frontal": int(row["frontal"]),
        "lateral": int(row["lateral"]),
        "oblique": int(row["oblique"]),
        "boxes": str(boxes)
    }

    records.append(record)

prepared_df = pd.DataFrame(records)

print()
print("Images found:", len(prepared_df))
print("Missing images:", missing_images)
print("Missing fracture XML:", missing_xml)
print("Bounding boxes:", total_boxes)

print()
print("Fracture distribution:")
print(prepared_df["fractured"].value_counts())

print()
print("Body parts:")
print(
    prepared_df[
        ["hand", "leg", "hip", "shoulder", "mixed"]
    ].sum()
)

OUTPUT.mkdir(parents=True, exist_ok=True)

metadata_path = OUTPUT / "fracatlas_metadata.csv"

prepared_df.to_csv(metadata_path, index=False)

print()
print(f"Metadata saved to:")
print(metadata_path)

print()
print("Creating train / val / test split...")

fractured_df = prepared_df[prepared_df["fractured"] == 1].copy()
non_fractured_df = prepared_df[prepared_df["fractured"] == 0].copy()

fractured_df = fractured_df.sample(frac=1, random_state=SEED)
non_fractured_df = non_fractured_df.sample(frac=1, random_state=SEED)

def split_dataframe(data):

    n = len(data)

    train_end = int(n * TRAIN_RATIO)
    val_end = train_end + int(n * VAL_RATIO)

    train = data.iloc[:train_end]
    val = data.iloc[train_end:val_end]
    test = data.iloc[val_end:]

    return train, val, test

fractured_train, fractured_val, fractured_test = split_dataframe(
    fractured_df
)

normal_train, normal_val, normal_test = split_dataframe(
    non_fractured_df
)

train_df = pd.concat(
    [fractured_train, normal_train],
    ignore_index=True
)

val_df = pd.concat(
    [fractured_val, normal_val],
    ignore_index=True
)

test_df = pd.concat(
    [fractured_test, normal_test],
    ignore_index=True
)

train_df = train_df.sample(frac=1, random_state=SEED).reset_index(drop=True)
val_df = val_df.sample(frac=1, random_state=SEED).reset_index(drop=True)
test_df = test_df.sample(frac=1, random_state=SEED).reset_index(drop=True)

train_df.to_csv(OUTPUT / "train.csv", index=False)
val_df.to_csv(OUTPUT / "val.csv", index=False)
test_df.to_csv(OUTPUT / "test.csv", index=False)

print()
print("=" * 60)
print("FINAL SPLIT")
print("=" * 60)

print(f"Train: {len(train_df)}")
print(f"Validation: {len(val_df)}")
print(f"Test: {len(test_df)}")

print()
print("Train:")
print(train_df["fractured"].value_counts())

print()
print("Validation:")
print(val_df["fractured"].value_counts())

print()
print("Test:")
print(test_df["fractured"].value_counts())

print()
print("Done!")