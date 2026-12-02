import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split

METADATA = "dataset/train_metadata.csv"

TRAIN_OUTPUT = "dataset/train_split.csv"
VAL_OUTPUT = "dataset/val_split.csv"

RANDOM_STATE = 42
VAL_SIZE = 0.20
NUM_CLASSES = 22

BODY_PARTS = [
    "Abdomen",
    "Ankle",
    "Cervical Spine",
    "Chest",
    "Clavicles",
    "Elbow",
    "Feet",
    "Finger",
    "Forearm",
    "Hand",
    "Hip",
    "Knee",
    "Lower Leg",
    "Lumbar Spine",
    "Others",
    "Pelvis",
    "Shoulder",
    "Sinus",
    "Skull",
    "Thigh",
    "Thoracic Spine",
    "Wrist"
]


# ============================================================
# LOAD DATA
# ============================================================

df = pd.read_csv(METADATA)

print("=" * 70)
print("CREATING MULTI-LABEL TRAIN / VALIDATION SPLIT")
print("=" * 70)

print(f"\nTotal images: {len(df)}")


# ============================================================
# CREATE MULTI-HOT LABEL MATRIX
# ============================================================

Y = np.zeros(
    (len(df), NUM_CLASSES),
    dtype=np.int32
)

for i, target in enumerate(df["Target"].astype(str)):

    for label in target.split():

        class_id = int(label)

        Y[i, class_id] = 1


# ============================================================
# INITIAL RANDOM SPLIT
# ============================================================

indices = np.arange(len(df))

train_idx, val_idx = train_test_split(
    indices,
    test_size=VAL_SIZE,
    random_state=RANDOM_STATE,
    shuffle=True
)


# ============================================================
# MAKE SURE RARE CLASSES APPEAR IN VALIDATION
# ============================================================

train_idx = list(train_idx)
val_idx = list(val_idx)

for class_id in range(NUM_CLASSES):

    # Images containing this class
    class_indices = np.where(Y[:, class_id] == 1)[0]

    if len(class_indices) < 2:
        continue

    # Check whether class exists in validation
    has_validation = any(
        Y[i, class_id] == 1
        for i in val_idx
    )

    if not has_validation:

        # Find candidates currently in training
        candidates = [
            i for i in train_idx
            if Y[i, class_id] == 1
        ]

        if candidates:

            selected = candidates[0]

            train_idx.remove(selected)
            val_idx.append(selected)


# ============================================================
# FINAL DATAFRAMES
# ============================================================

train_df = df.iloc[train_idx].reset_index(drop=True)
val_df = df.iloc[val_idx].reset_index(drop=True)


# ============================================================
# SAVE
# ============================================================

train_df.to_csv(
    TRAIN_OUTPUT,
    index=False
)

val_df.to_csv(
    VAL_OUTPUT,
    index=False
)


# ============================================================
# DISTRIBUTION
# ============================================================

train_counts = [0] * NUM_CLASSES
val_counts = [0] * NUM_CLASSES

for target in train_df["Target"].astype(str):

    for label in target.split():

        train_counts[int(label)] += 1


for target in val_df["Target"].astype(str):

    for label in target.split():

        val_counts[int(label)] += 1


print("\n" + "=" * 70)
print("FINAL SPLIT")
print("=" * 70)

print(f"\nTraining images:   {len(train_df)}")
print(f"Validation images: {len(val_df)}")


print("\nLABEL DISTRIBUTION")
print("-" * 70)

for i in range(NUM_CLASSES):

    print(
        f"{i:2d}  "
        f"{BODY_PARTS[i]:20s} "
        f"Train: {train_counts[i]:4d}  "
        f"Val: {val_counts[i]:3d}"
    )


print("\nFiles created:")
print(TRAIN_OUTPUT)
print(VAL_OUTPUT)


# ============================================================
# VALIDATION CHECK
# ============================================================

missing_validation = []

for i in range(NUM_CLASSES):

    total = train_counts[i] + val_counts[i]

    if total >= 2 and val_counts[i] == 0:

        missing_validation.append(
            BODY_PARTS[i]
        )


if missing_validation:

    print("\n⚠ Classes still missing from validation:")

    for name in missing_validation:
        print(" -", name)

else:

    print(
        "\n✅ Every class with >=2 samples "
        "has validation representation."
    )


print("\n" + "=" * 70)
print("SPLIT COMPLETE")
print("=" * 70)