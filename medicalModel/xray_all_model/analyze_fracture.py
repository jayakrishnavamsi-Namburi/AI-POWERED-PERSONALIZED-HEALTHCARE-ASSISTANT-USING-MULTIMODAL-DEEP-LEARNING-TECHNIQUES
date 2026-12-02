import os
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report
)

# ============================================================
# CONFIGURATION
# ============================================================

CSV_PATH = r"results\fracture_test_predictions.csv"

OUTPUT_DIR = r"results"

FALSE_POSITIVE_FILE = os.path.join(
    OUTPUT_DIR,
    "fracture_false_positives.csv"
)

FALSE_NEGATIVE_FILE = os.path.join(
    OUTPUT_DIR,
    "fracture_false_negatives.csv"
)

METRICS_FILE = os.path.join(
    OUTPUT_DIR,
    "fracture_classification_metrics.csv"
)

CONFUSION_MATRIX_FILE = os.path.join(
    OUTPUT_DIR,
    "fracture_confusion_matrix.csv"
)

REPORT_FILE = os.path.join(
    OUTPUT_DIR,
    "fracture_classification_report.txt"
)


# ============================================================
# CREATE OUTPUT DIRECTORY
# ============================================================

os.makedirs(OUTPUT_DIR, exist_ok=True)


# ============================================================
# HEADER
# ============================================================

print()
print("=" * 70)
print("RESNET-50 FRACTURE CLASSIFICATION EVALUATION")
print("=" * 70)
print()

print("Prediction CSV:")
print(CSV_PATH)

print()


# ============================================================
# CHECK CSV
# ============================================================

if not os.path.exists(CSV_PATH):

    print("=" * 70)
    print("ERROR")
    print("=" * 70)

    print()
    print("CSV file not found:")
    print(CSV_PATH)

    print()
    print("Please check that the file exists at:")
    print(os.path.abspath(CSV_PATH))

    exit()


# ============================================================
# LOAD CSV
# ============================================================

print("Loading prediction CSV...")

df = pd.read_csv(CSV_PATH)

print("CSV loaded successfully.")

print()


# ============================================================
# BASIC INFORMATION
# ============================================================

print("=" * 70)
print("DATASET INFORMATION")
print("=" * 70)
print()

print(f"Total test images: {len(df)}")

print()

print("Columns found:")
print(list(df.columns))

print()


# ============================================================
# CHECK REQUIRED COLUMNS
# ============================================================

required_columns = [
    "actual",
    "prediction"
]

missing_columns = [
    column
    for column in required_columns
    if column not in df.columns
]

if missing_columns:

    print("=" * 70)
    print("ERROR: REQUIRED COLUMNS MISSING")
    print("=" * 70)

    print()

    print("Missing columns:")
    for column in missing_columns:
        print("-", column)

    print()

    print("Available columns:")
    print(list(df.columns))

    exit()


# ============================================================
# CLEAN LABEL TEXT
# ============================================================

df["actual"] = (
    df["actual"]
    .astype(str)
    .str.strip()
    .str.upper()
)

df["prediction"] = (
    df["prediction"]
    .astype(str)
    .str.strip()
    .str.upper()
)


# ============================================================
# VALID CLASSES
# ============================================================

VALID_CLASSES = [
    "NOT FRACTURED",
    "FRACTURED"
]


# ============================================================
# CHECK LABELS
# ============================================================

actual_classes = set(df["actual"].unique())
prediction_classes = set(df["prediction"].unique())

unknown_actual = actual_classes - set(VALID_CLASSES)
unknown_prediction = prediction_classes - set(VALID_CLASSES)

if unknown_actual:

    print("WARNING: Unknown actual classes found:")
    print(unknown_actual)
    print()

if unknown_prediction:

    print("WARNING: Unknown prediction classes found:")
    print(unknown_prediction)
    print()


# ============================================================
# CLASS DISTRIBUTION
# ============================================================

print("=" * 70)
print("ACTUAL CLASS DISTRIBUTION")
print("=" * 70)
print()

print(
    df["actual"].value_counts()
)

print()


print("=" * 70)
print("PREDICTED CLASS DISTRIBUTION")
print("=" * 70)
print()

print(
    df["prediction"].value_counts()
)

print()


# ============================================================
# CONFUSION MATRIX COUNTS
# ============================================================

true_positive = len(
    df[
        (df["actual"] == "FRACTURED") &
        (df["prediction"] == "FRACTURED")
    ]
)

true_negative = len(
    df[
        (df["actual"] == "NOT FRACTURED") &
        (df["prediction"] == "NOT FRACTURED")
    ]
)

false_positive = len(
    df[
        (df["actual"] == "NOT FRACTURED") &
        (df["prediction"] == "FRACTURED")
    ]
)

false_negative = len(
    df[
        (df["actual"] == "FRACTURED") &
        (df["prediction"] == "NOT FRACTURED")
    ]
)


# ============================================================
# PRINT CONFUSION MATRIX COUNTS
# ============================================================

print("=" * 70)
print("CONFUSION MATRIX COUNTS")
print("=" * 70)
print()

print(f"True Positive  : {true_positive}")
print(f"True Negative  : {true_negative}")
print(f"False Positive : {false_positive}")
print(f"False Negative : {false_negative}")

print()


# ============================================================
# CONVERT LABELS TO BINARY
# ============================================================

# 1 = FRACTURED
# 0 = NOT FRACTURED

y_true = (
    df["actual"] == "FRACTURED"
).astype(int)

y_pred = (
    df["prediction"] == "FRACTURED"
).astype(int)


# ============================================================
# CALCULATE METRICS
# ============================================================

accuracy = accuracy_score(
    y_true,
    y_pred
)

precision = precision_score(
    y_true,
    y_pred,
    zero_division=0
)

recall = recall_score(
    y_true,
    y_pred,
    zero_division=0
)

f1 = f1_score(
    y_true,
    y_pred,
    zero_division=0
)

error_rate = (
    1 - accuracy
)


# ============================================================
# PRINT FINAL METRICS
# ============================================================

print("=" * 70)
print("RESNET-50 FRACTURE CLASSIFICATION METRICS")
print("=" * 70)
print()

print(
    f"Accuracy  : {accuracy:.4f} "
    f"({accuracy * 100:.2f}%)"
)

print(
    f"Precision : {precision:.4f} "
    f"({precision * 100:.2f}%)"
)

print(
    f"Recall    : {recall:.4f} "
    f"({recall * 100:.2f}%)"
)

print(
    f"F1-Score  : {f1:.4f} "
    f"({f1 * 100:.2f}%)"
)

print(
    f"Error Rate: {error_rate:.4f} "
    f"({error_rate * 100:.2f}%)"
)

print()


# ============================================================
# CONFUSION MATRIX
# ============================================================

cm = confusion_matrix(
    y_true,
    y_pred,
    labels=[0, 1]
)

print("=" * 70)
print("CONFUSION MATRIX")
print("=" * 70)
print()

print("                 Predicted")
print("              Not Fractured  Fractured")
print()
print(
    f"Actual Not     {cm[0, 0]:10d}  {cm[0, 1]:9d}"
)
print(
    f"Actual Fract.  {cm[1, 0]:10d}  {cm[1, 1]:9d}"
)

print()


# ============================================================
# CLASSIFICATION REPORT
# ============================================================

print("=" * 70)
print("CLASSIFICATION REPORT")
print("=" * 70)
print()

report = classification_report(
    y_true,
    y_pred,
    labels=[0, 1],
    target_names=[
        "NOT FRACTURED",
        "FRACTURED"
    ],
    zero_division=0
)

print(report)


# ============================================================
# FALSE POSITIVES
# ============================================================

fp = df[
    (df["actual"] == "NOT FRACTURED") &
    (df["prediction"] == "FRACTURED")
].copy()

print("=" * 70)
print("FALSE POSITIVES")
print("=" * 70)
print()

if len(fp) == 0:

    print("No false positives.")

else:

    print(
        f"Found {len(fp)} false positives."
    )

    print()

    for index, row in fp.iterrows():

        if "fracture_probability" in df.columns:

            print(
                f"Image: {row['image_path']}"
            )

            print(
                f"Fracture probability: "
                f"{float(row['fracture_probability']) * 100:.4f}%"
            )

        elif "confidence" in df.columns:

            print(
                f"Image: {row['image_path']}"
            )

            print(
                f"Confidence: "
                f"{float(row['confidence']) * 100:.4f}%"
            )

        else:

            print(
                f"Image: {row.get('image_path', 'Unknown')}"
            )

        print("-" * 60)

print()


# ============================================================
# FALSE NEGATIVES
# ============================================================

fn = df[
    (df["actual"] == "FRACTURED") &
    (df["prediction"] == "NOT FRACTURED")
].copy()

print("=" * 70)
print("FALSE NEGATIVES")
print("=" * 70)
print()

if len(fn) == 0:

    print("No false negatives.")

else:

    print(
        f"Found {len(fn)} false negatives."
    )

    print()

    for index, row in fn.iterrows():

        print(
            f"Image: {row.get('image_path', 'Unknown')}"
        )

        if "fracture_probability" in df.columns:

            print(
                f"Fracture probability: "
                f"{float(row['fracture_probability']) * 100:.4f}%"
            )

        if "confidence" in df.columns:

            print(
                f"Confidence: "
                f"{float(row['confidence']) * 100:.4f}%"
            )

        print("-" * 60)

print()


# ============================================================
# SAVE FALSE POSITIVES
# ============================================================

fp.to_csv(
    FALSE_POSITIVE_FILE,
    index=False
)

print(
    "False positives saved:"
)

print(
    FALSE_POSITIVE_FILE
)

print()


# ============================================================
# SAVE FALSE NEGATIVES
# ============================================================

fn.to_csv(
    FALSE_NEGATIVE_FILE,
    index=False
)

print(
    "False negatives saved:"
)

print(
    FALSE_NEGATIVE_FILE
)

print()


# ============================================================
# MOST UNCERTAIN CASES
# ============================================================

if "fracture_probability" in df.columns:

    print("=" * 70)
    print("MOST UNCERTAIN TEST IMAGES")
    print("=" * 70)
    print()

    df["distance_from_50"] = abs(
        df["fracture_probability"].astype(float) - 0.5
    )

    uncertain = df.sort_values(
        "distance_from_50"
    ).head(20)

    for index, row in uncertain.iterrows():

        print(
            f"{float(row['fracture_probability']) * 100:7.2f}% "
            f"| {row['actual']:15s} "
            f"| {row['prediction']:15s} "
            f"| {row.get('image_path', 'Unknown')}"
        )

    print()


# ============================================================
# MOST CONFIDENT WRONG PREDICTIONS
# ============================================================

errors = df[
    df["actual"] != df["prediction"]
].copy()

print("=" * 70)
print("MOST CONFIDENT WRONG PREDICTIONS")
print("=" * 70)
print()

if len(errors) == 0:

    print("No classification errors.")

else:

    if "confidence" in errors.columns:

        errors["confidence_percent"] = (
            errors["confidence"].astype(float) * 100
        )

        errors = errors.sort_values(
            "confidence_percent",
            ascending=False
        )

        for index, row in errors.iterrows():

            print(
                f"Actual: {row['actual']:15s} "
                f"| Predicted: {row['prediction']:15s} "
                f"| Confidence: "
                f"{float(row['confidence']) * 100:.2f}%"
            )

            print(
                f"Image: {row.get('image_path', 'Unknown')}"
            )

            print("-" * 60)

    elif "fracture_probability" in errors.columns:

        errors["confidence_percent"] = (
            errors["fracture_probability"]
            .astype(float)
            .apply(
                lambda x: max(x, 1 - x) * 100
            )
        )

        errors = errors.sort_values(
            "confidence_percent",
            ascending=False
        )

        for index, row in errors.iterrows():

            print(
                f"Actual: {row['actual']:15s} "
                f"| Predicted: {row['prediction']:15s} "
                f"| Confidence: "
                f"{float(row['confidence_percent']):.2f}%"
            )

            print(
                f"Image: {row.get('image_path', 'Unknown')}"
            )

            print("-" * 60)

    else:

        print(
            "Confidence information not available in CSV."
        )

print()


# ============================================================
# SAVE METRICS
# ============================================================

metrics = pd.DataFrame({
    "Metric": [
        "Accuracy",
        "Precision",
        "Recall",
        "F1-Score",
        "Error Rate",
        "True Positive",
        "True Negative",
        "False Positive",
        "False Negative",
        "Total Test Images"
    ],

    "Value": [
        accuracy,
        precision,
        recall,
        f1,
        error_rate,
        true_positive,
        true_negative,
        false_positive,
        false_negative,
        len(df)
    ]
})

metrics.to_csv(
    METRICS_FILE,
    index=False
)


# ============================================================
# SAVE CONFUSION MATRIX
# ============================================================

cm_df = pd.DataFrame(
    cm,
    index=[
        "Actual Not Fractured",
        "Actual Fractured"
    ],
    columns=[
        "Predicted Not Fractured",
        "Predicted Fractured"
    ]
)

cm_df.to_csv(
    CONFUSION_MATRIX_FILE
)


# ============================================================
# SAVE TEXT REPORT
# ============================================================

with open(
    REPORT_FILE,
    "w",
    encoding="utf-8"
) as file:

    file.write(
        "RESNET-50 FRACTURE CLASSIFICATION EVALUATION\n"
    )

    file.write(
        "=" * 60 + "\n\n"
    )

    file.write(
        f"Total Test Images: {len(df)}\n\n"
    )

    file.write(
        "METRICS\n"
    )

    file.write(
        "-" * 60 + "\n"
    )

    file.write(
        f"Accuracy  : {accuracy:.4f} ({accuracy * 100:.2f}%)\n"
    )

    file.write(
        f"Precision : {precision:.4f} ({precision * 100:.2f}%)\n"
    )

    file.write(
        f"Recall    : {recall:.4f} ({recall * 100:.2f}%)\n"
    )

    file.write(
        f"F1-Score  : {f1:.4f} ({f1 * 100:.2f}%)\n"
    )

    file.write(
        f"Error Rate: {error_rate:.4f} ({error_rate * 100:.2f}%)\n\n"
    )

    file.write(
        "CONFUSION MATRIX\n"
    )

    file.write(
        "-" * 60 + "\n"
    )

    file.write(
        f"True Positive : {true_positive}\n"
    )

    file.write(
        f"True Negative : {true_negative}\n"
    )

    file.write(
        f"False Positive: {false_positive}\n"
    )

    file.write(
        f"False Negative: {false_negative}\n\n"
    )

    file.write(
        "CLASSIFICATION REPORT\n"
    )

    file.write(
        "-" * 60 + "\n"
    )

    file.write(report)


# ============================================================
# FINAL SUMMARY
# ============================================================

print("=" * 70)
print("FINAL SUMMARY")
print("=" * 70)
print()

print(
    f"Total test images : {len(df)}"
)

print(
    f"True positives    : {true_positive}"
)

print(
    f"True negatives    : {true_negative}"
)

print(
    f"False positives   : {false_positive}"
)

print(
    f"False negatives   : {false_negative}"
)

print()

print(
    f"Accuracy          : {accuracy * 100:.2f}%"
)

print(
    f"Precision         : {precision * 100:.2f}%"
)

print(
    f"Recall            : {recall * 100:.2f}%"
)

print(
    f"F1-Score          : {f1 * 100:.2f}%"
)

print(
    f"Error Rate        : {error_rate * 100:.2f}%"
)

print()

print("=" * 70)
print("FILES SAVED")
print("=" * 70)
print()

print(METRICS_FILE)
print(CONFUSION_MATRIX_FILE)
print(FALSE_POSITIVE_FILE)
print(FALSE_NEGATIVE_FILE)
print(REPORT_FILE)

print()

print("=" * 70)
print("EVALUATION COMPLETE")
print("=" * 70)