import os
import pandas as pd
import pydicom
from tqdm import tqdm

# ============================================================
# CONFIGURATION
# ============================================================

CSV_PATH = "dataset/train.csv"
DICOM_ROOT = "dataset/train"
OUTPUT_PATH = "dataset/train_metadata.csv"


# ============================================================
# LOAD ORIGINAL CSV
# ============================================================

print("=" * 70)
print("PREPARING X-RAY TRAINING METADATA")
print("=" * 70)

df = pd.read_csv(CSV_PATH)

print(f"\nCSV records: {len(df)}")

# Make UID strings
df["SOPInstanceUID"] = df["SOPInstanceUID"].astype(str)

# Dictionary:
# SOPInstanceUID -> Target
label_map = dict(
    zip(
        df["SOPInstanceUID"],
        df["Target"].astype(str)
    )
)


# ============================================================
# FIND ALL DICOM FILES
# ============================================================

print("\nSearching for DICOM files...")

dicom_files = []

for root, _, files in os.walk(DICOM_ROOT):

    for file in files:

        if file.lower().endswith(".dcm"):

            full_path = os.path.join(root, file)

            dicom_files.append(full_path)

print(f"DICOM files found: {len(dicom_files)}")


# ============================================================
# MATCH DICOM → CSV USING SOPInstanceUID
# ============================================================

records = []

missing = 0
failed = 0

print("\nMatching DICOM files with CSV labels...")

for path in tqdm(dicom_files):

    try:

        ds = pydicom.dcmread(
            path,
            stop_before_pixels=True
        )

        uid = str(ds.SOPInstanceUID)

        if uid in label_map:

            records.append(
                {
                    "image_path": path,
                    "SOPInstanceUID": uid,
                    "Target": label_map[uid]
                }
            )

        else:

            missing += 1

    except Exception:

        failed += 1


# ============================================================
# CREATE DATAFRAME
# ============================================================

metadata = pd.DataFrame(records)


# ============================================================
# SAVE
# ============================================================

metadata.to_csv(
    OUTPUT_PATH,
    index=False
)


# ============================================================
# RESULTS
# ============================================================

print("\n" + "=" * 70)
print("METADATA PREPARATION COMPLETE")
print("=" * 70)

print(f"Original CSV records : {len(df)}")
print(f"DICOM files found    : {len(dicom_files)}")
print(f"Matched records      : {len(metadata)}")
print(f"Missing records      : {missing}")
print(f"Read failures        : {failed}")

print(f"\nSaved to:")
print(OUTPUT_PATH)


# ============================================================
# SHOW SAMPLE
# ============================================================

print("\nFirst 10 records:")
print(
    metadata.head(10).to_string(index=False)
)


# ============================================================
# TARGET DISTRIBUTION
# ============================================================

print("\nTarget distribution:")

print(
    metadata["Target"]
    .value_counts()
    .sort_index()
)


if len(metadata) == len(df):

    print("\n✅ SUCCESS!")
    print("All training images have matching labels.")

else:

    print("\n⚠ WARNING!")
    print("Some records could not be matched.")