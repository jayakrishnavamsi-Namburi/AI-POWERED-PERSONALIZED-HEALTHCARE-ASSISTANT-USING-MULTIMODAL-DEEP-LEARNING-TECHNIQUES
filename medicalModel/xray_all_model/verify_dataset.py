import os
import pandas as pd
import pydicom

CSV_PATH = "dataset/train.csv"
DICOM_ROOT = "dataset/train"

print("=" * 60)
print("UNIFESP X-RAY DATASET VERIFICATION")
print("=" * 60)

# Load CSV
df = pd.read_csv(CSV_PATH)

print(f"\nCSV records: {len(df)}")

csv_uids = set(df["SOPInstanceUID"].astype(str))

print(f"Unique CSV UIDs: {len(csv_uids)}")

# Find DICOM files
dicom_files = []

for root, _, files in os.walk(DICOM_ROOT):
    for file in files:
        if file.lower().endswith(".dcm"):
            dicom_files.append(os.path.join(root, file))

print(f"DICOM files found: {len(dicom_files)}")

# Read DICOM metadata
matched = set()
failed = 0

print("\nReading DICOM metadata...")

for i, path in enumerate(dicom_files, 1):

    try:
        ds = pydicom.dcmread(path, stop_before_pixels=True)

        uid = str(ds.SOPInstanceUID)

        if uid in csv_uids:
            matched.add(uid)

    except Exception as e:
        failed += 1

    if i % 200 == 0:
        print(f"Processed {i}/{len(dicom_files)}")

missing = csv_uids - matched
extra = matched - csv_uids

print("\n" + "=" * 60)
print("RESULT")
print("=" * 60)

print(f"CSV records:       {len(df)}")
print(f"DICOM files:       {len(dicom_files)}")
print(f"UID matches:       {len(matched)}")
print(f"Missing CSV UIDs:  {len(missing)}")
print(f"Read failures:     {failed}")

if missing:
    print("\nFirst missing UIDs:")
    for uid in list(missing)[:10]:
        print(uid)

if len(matched) == len(csv_uids) and failed == 0:
    print("\nSUCCESS! Dataset is correctly matched.")
else:
    print("\nWARNING: Dataset needs further investigation.")