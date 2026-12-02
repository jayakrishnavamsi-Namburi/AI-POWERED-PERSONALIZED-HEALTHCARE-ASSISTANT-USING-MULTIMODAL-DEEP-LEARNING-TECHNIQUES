import os
import numpy as np
import pandas as pd
import pydicom
import matplotlib.pyplot as plt
from PIL import Image

# ==============================
# CONFIGURATION
# ==============================

CSV_PATH = "dataset/train.csv"
DICOM_ROOT = "dataset/train"

BODY_PARTS = {
    0: "Abdomen",
    1: "Ankle",
    2: "Cervical Spine",
    3: "Chest",
    4: "Clavicles",
    5: "Elbow",
    6: "Feet",
    7: "Finger",
    8: "Forearm",
    9: "Hand",
    10: "Hip",
    11: "Knee",
    12: "Lower Leg",
    13: "Lumbar Spine",
    14: "Others",
    15: "Pelvis",
    16: "Shoulder",
    17: "Sinus",
    18: "Skull",
    19: "Thigh",
    20: "Thoracic Spine",
    21: "Wrist"
}


# ==============================
# LOAD CSV
# ==============================

df = pd.read_csv(CSV_PATH)

print("=" * 60)
print("DICOM PIPELINE TEST")
print("=" * 60)

print(f"CSV records: {len(df)}")


# ==============================
# FIND FIRST DICOM
# ==============================

dicom_path = None

for root, _, files in os.walk(DICOM_ROOT):
    for file in files:
        if file.lower().endswith(".dcm"):
            dicom_path = os.path.join(root, file)
            break

    if dicom_path:
        break


if dicom_path is None:
    raise FileNotFoundError("No DICOM file found!")


print("\nDICOM:")
print(dicom_path)


# ==============================
# READ DICOM
# ==============================

ds = pydicom.dcmread(dicom_path)

print("\nDICOM INFORMATION")
print("-" * 60)

print("SOPInstanceUID:", ds.SOPInstanceUID)

print("Rows:", getattr(ds, "Rows", "Unknown"))
print("Columns:", getattr(ds, "Columns", "Unknown"))

print("Photometric Interpretation:",
      getattr(ds, "PhotometricInterpretation", "Unknown"))


# ==============================
# PIXEL DATA
# ==============================

pixels = ds.pixel_array

print("\nPIXEL INFORMATION")
print("-" * 60)

print("Original shape:", pixels.shape)
print("Original dtype:", pixels.dtype)

print("Min:", pixels.min())
print("Max:", pixels.max())


# ==============================
# NORMALIZE
# ==============================

pixels = pixels.astype(np.float32)

min_value = pixels.min()
max_value = pixels.max()

if max_value > min_value:
    pixels = (pixels - min_value) / (max_value - min_value)
else:
    pixels = np.zeros_like(pixels)

pixels = (pixels * 255).astype(np.uint8)


# ==============================
# HANDLE MONOCHROME
# ==============================

if getattr(ds, "PhotometricInterpretation", "") == "MONOCHROME1":
    pixels = 255 - pixels


# ==============================
# RESIZE
# ==============================

image = Image.fromarray(pixels)

image = image.convert("L")

image = image.resize((224, 224))

print("\nFINAL IMAGE")
print("-" * 60)

print("Final size:", image.size)
print("Mode:", image.mode)


# ==============================
# GET LABEL
# ==============================

uid = str(ds.SOPInstanceUID)

row = df[df["SOPInstanceUID"].astype(str) == uid]

if len(row) == 0:

    print("\nWARNING: UID not found in CSV.")

else:

    target = str(row.iloc[0]["Target"])

    labels = target.split()

    print("\nBODY-PART LABELS")
    print("-" * 60)

    print("Target:", target)

    for label in labels:

        label_id = int(label)

        print(
            f"{label_id}: {BODY_PARTS[label_id]}"
        )


# ==============================
# DISPLAY
# ==============================

plt.figure(figsize=(6, 6))

plt.imshow(image, cmap="gray")

plt.title("UNIFESP X-Ray Sample")

plt.axis("off")

plt.tight_layout()

plt.show()


print("\n" + "=" * 60)
print("PIPELINE TEST COMPLETED")
print("=" * 60)