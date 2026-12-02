import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split


# ============================================================
# CONFIG
# ============================================================

INPUT_CSV = "dataset/train_metadata.csv"

TRAIN_CSV = "dataset/train_split.csv"
VAL_CSV = "dataset/val_split.csv"
TEST_CSV = "dataset/test_split.csv"

RANDOM_STATE = 42

TEST_SIZE = 0.15
VAL_SIZE = 0.15

NUM_CLASSES = 22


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


# ============================================================
# LABEL PARSER
# ============================================================

def parse_labels(target):

    return set(
        int(x)
        for x in str(target).strip().split()
    )


# ============================================================
# STRATIFICATION KEY
# ============================================================

def make_key(target):

    labels = parse_labels(target)

    return "_".join(
        str(x)
        for x in sorted(labels)
    )


# ============================================================
# MAIN
# ============================================================

print("=" * 70)
print("CREATING FINAL UNSEEN TEST SET")
print("=" * 70)

print()


# ============================================================
# LOAD DATA
# ============================================================

df = pd.read_csv(INPUT_CSV)

print("Total images:", len(df))


# ============================================================
# DUPLICATE CHECK
# ============================================================

duplicate_uids = df["SOPInstanceUID"].duplicated().sum()

print("Duplicate UIDs:", duplicate_uids)

if duplicate_uids > 0:

    print()
    print("Removing duplicate UIDs...")

    df = df.drop_duplicates(
        subset=["SOPInstanceUID"]
    ).reset_index(drop=True)

    print(
        "Images after removing duplicates:",
        len(df)
    )


# ============================================================
# CREATE LABEL COMBINATION
# ============================================================

df["_label_key"] = df["Target"].apply(
    make_key
)


# ============================================================
# SHOW LABEL GROUPS
# ============================================================

group_counts = df["_label_key"].value_counts()

print()
print(
    "Unique label combinations:",
    len(group_counts)
)

print(
    "Groups with >=2 samples:",
    (group_counts >= 2).sum()
)

print(
    "Groups with 1 sample:",
    (group_counts == 1).sum()
)


# ============================================================
# SPLIT BY LABEL COMBINATION
# ============================================================

train_parts = []
val_parts = []
test_parts = []

rng = np.random.RandomState(RANDOM_STATE)


for label_key, group in df.groupby("_label_key"):

    group = group.sample(
        frac=1,
        random_state=RANDOM_STATE
    ).reset_index(drop=True)

    n = len(group)

    # --------------------------------------------------------
    # VERY SMALL GROUP
    # --------------------------------------------------------

    if n == 1:

        # Single sample goes to training.
        # It cannot safely appear in validation/test.
        train_parts.append(group)

    # --------------------------------------------------------
    # 2 SAMPLES
    # --------------------------------------------------------

    elif n == 2:

        # One train, one validation.
        train_parts.append(
            group.iloc[:1]
        )

        val_parts.append(
            group.iloc[1:]
        )

    # --------------------------------------------------------
    # 3 SAMPLES
    # --------------------------------------------------------

    elif n == 3:

        # 1 train, 1 validation, 1 test.
        train_parts.append(
            group.iloc[:1]
        )

        val_parts.append(
            group.iloc[1:2]
        )

        test_parts.append(
            group.iloc[2:3]
        )

    # --------------------------------------------------------
    # 4+ SAMPLES
    # --------------------------------------------------------

    else:

        # Approximately 15% test
        n_test = max(
            1,
            round(n * TEST_SIZE)
        )

        # Approximately 15% validation
        n_val = max(
            1,
            round(n * VAL_SIZE)
        )

        # Make sure at least one remains for training
        if n_test + n_val >= n:

            n_val = 1
            n_test = 1

        # Test
        test_group = group.iloc[
            :n_test
        ]

        # Validation
        val_group = group.iloc[
            n_test:n_test + n_val
        ]

        # Training
        train_group = group.iloc[
            n_test + n_val:
        ]

        train_parts.append(train_group)
        val_parts.append(val_group)
        test_parts.append(test_group)


# ============================================================
# COMBINE
# ============================================================

train_df = pd.concat(
    train_parts,
    ignore_index=True
)

val_df = pd.concat(
    val_parts,
    ignore_index=True
)

test_df = pd.concat(
    test_parts,
    ignore_index=True
)


# ============================================================
# REMOVE HELPER COLUMN
# ============================================================

train_df = train_df.drop(
    columns=["_label_key"]
)

val_df = val_df.drop(
    columns=["_label_key"]
)

test_df = test_df.drop(
    columns=["_label_key"]
)


# ============================================================
# SHUFFLE
# ============================================================

train_df = train_df.sample(
    frac=1,
    random_state=RANDOM_STATE
).reset_index(drop=True)

val_df = val_df.sample(
    frac=1,
    random_state=RANDOM_STATE
).reset_index(drop=True)

test_df = test_df.sample(
    frac=1,
    random_state=RANDOM_STATE
).reset_index(drop=True)


# ============================================================
# SAVE
# ============================================================

train_df.to_csv(
    TRAIN_CSV,
    index=False
)

val_df.to_csv(
    VAL_CSV,
    index=False
)

test_df.to_csv(
    TEST_CSV,
    index=False
)


# ============================================================
# FINAL COUNTS
# ============================================================

print()
print("=" * 70)
print("FINAL SPLIT")
print("=" * 70)

print()

print(
    f"Training images:   {len(train_df)}"
)

print(
    f"Validation images: {len(val_df)}"
)

print(
    f"Test images:       {len(test_df)}"
)

print(
    f"Total:             "
    f"{len(train_df) + len(val_df) + len(test_df)}"
)


# ============================================================
# UID OVERLAP CHECK
# ============================================================

train_uids = set(
    train_df["SOPInstanceUID"]
)

val_uids = set(
    val_df["SOPInstanceUID"]
)

test_uids = set(
    test_df["SOPInstanceUID"]
)


print()
print("=" * 70)
print("UID OVERLAP CHECK")
print("=" * 70)

print()

print(
    "Train ∩ Validation:",
    len(train_uids & val_uids)
)

print(
    "Train ∩ Test:",
    len(train_uids & test_uids)
)

print(
    "Validation ∩ Test:",
    len(val_uids & test_uids)
)

print(
    "Unique UIDs:",
    len(
        train_uids |
        val_uids |
        test_uids
    )
)


# ============================================================
# TEST LABEL DISTRIBUTION
# ============================================================

print()
print("=" * 70)
print("TEST SET LABEL DISTRIBUTION")
print("=" * 70)

test_counts = {
    i: 0
    for i in range(NUM_CLASSES)
}

for target in test_df["Target"]:

    labels = parse_labels(target)

    for label in labels:

        if label in test_counts:

            test_counts[label] += 1


print()

for class_id in range(NUM_CLASSES):

    print(
        f"{class_id:2d} "
        f"{BODY_PARTS[class_id]:20s} "
        f"Test: {test_counts[class_id]:4d}"
    )


# ============================================================
# FINAL VALIDATION
# ============================================================

total = (
    len(train_df)
    + len(val_df)
    + len(test_df)
)

no_overlap = (
    len(train_uids & val_uids) == 0
    and
    len(train_uids & test_uids) == 0
    and
    len(val_uids & test_uids) == 0
)

all_samples_present = (
    total == len(df)
)


print()
print("=" * 70)

if no_overlap and all_samples_present:

    print("✅ SPLIT SUCCESSFUL")
    print()
    print("All 1738 images are assigned exactly once.")
    print("No UID overlap exists.")
    print("Test set is unseen.")

else:

    print("❌ SPLIT VALIDATION FAILED")

print("=" * 70)

print()
print("Files created:")
print(TRAIN_CSV)
print(VAL_CSV)
print(TEST_CSV)

print()
print("DO NOT TRAIN ON test_split.csv.")
print("DO NOT tune the threshold using test_split.csv.")

print()
print("=" * 70)
print("TEST SET PREPARATION COMPLETE")
print("=" * 70)