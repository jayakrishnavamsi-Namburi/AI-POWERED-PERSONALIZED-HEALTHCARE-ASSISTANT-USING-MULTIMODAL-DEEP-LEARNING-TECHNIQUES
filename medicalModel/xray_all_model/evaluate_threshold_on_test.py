import os
import numpy as np
import pandas as pd


# ============================================================
# CONFIGURATION
# ============================================================

CSV_PATH = r"results\fracture_test_predictions.csv"

THRESHOLD_RESULTS = (
    r"results\fracture_threshold_results.csv"
)

OUTPUT_PATH = (
    r"results\fracture_test_threshold_comparison.csv"
)


# ============================================================
# LOAD TEST PREDICTIONS
# ============================================================

print()
print("=" * 70)
print("MODEL 2 — TEST THRESHOLD COMPARISON")
print("=" * 70)

print()

if not os.path.exists(CSV_PATH):

    raise SystemExit(
        f"Test prediction file not found: {CSV_PATH}"
    )


df = pd.read_csv(
    CSV_PATH
)


# ============================================================
# ACTUAL LABEL
# ============================================================
#
# FRACTURED     = 1
# NOT FRACTURED = 0
#
# ============================================================

actual = (
    df["actual"] == "FRACTURED"
).astype(int).values


probabilities = (
    df["fracture_probability"]
    .astype(float)
    .values
)


# ============================================================
# METRICS
# ============================================================

def calculate_metrics(
    actual,
    predicted
):

    tp = np.sum(
        (actual == 1) &
        (predicted == 1)
    )

    tn = np.sum(
        (actual == 0) &
        (predicted == 0)
    )

    fp = np.sum(
        (actual == 0) &
        (predicted == 1)
    )

    fn = np.sum(
        (actual == 1) &
        (predicted == 0)
    )


    accuracy = (
        (tp + tn) /
        len(actual)
    )


    if tp + fp > 0:

        precision = (
            tp /
            (tp + fp)
        )

    else:

        precision = 0.0


    if tp + fn > 0:

        recall = (
            tp /
            (tp + fn)
        )

    else:

        recall = 0.0


    if precision + recall > 0:

        f1 = (
            2 *
            precision *
            recall /
            (precision + recall)
        )

    else:

        f1 = 0.0


    return {
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "tp": int(tp),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn)
    }


# ============================================================
# THRESHOLDS TO COMPARE
# ============================================================

thresholds = [
    0.17,
    0.20,
    0.30,
    0.40,
    0.50,
    0.60,
    0.65,
    0.70
]


# ============================================================
# EVALUATE
# ============================================================

results = []


for threshold in thresholds:

    predicted = (
        probabilities >= threshold
    ).astype(int)


    metrics = calculate_metrics(
        actual,
        predicted
    )


    results.append(
        {
            "threshold": threshold,
            **metrics
        }
    )


results_df = pd.DataFrame(
    results
)


# ============================================================
# PRINT RESULTS
# ============================================================

print()

print(
    f"{'Threshold':>10} "
    f"{'Accuracy':>10} "
    f"{'Precision':>10} "
    f"{'Recall':>10} "
    f"{'F1':>10} "
    f"{'FP':>6} "
    f"{'FN':>6}"
)

print(
    "-" * 75
)


for _, row in results_df.iterrows():

    print(
        f"{row['threshold']:10.2f} "
        f"{row['accuracy'] * 100:9.2f}% "
        f"{row['precision'] * 100:9.2f}% "
        f"{row['recall'] * 100:9.2f}% "
        f"{row['f1'] * 100:9.2f}% "
        f"{int(row['fp']):6d} "
        f"{int(row['fn']):6d}"
    )


# ============================================================
# SAVE
# ============================================================

results_df.to_csv(
    OUTPUT_PATH,
    index=False
)


# ============================================================
# BEST TEST RESULT
# ============================================================

best_index = results_df[
    "f1"
].idxmax()


best = results_df.loc[
    best_index
]


# ============================================================
# FINAL
# ============================================================

print()

print("=" * 70)
print("TEST SET RESULT")
print("=" * 70)

print()

print(
    f"Best F1 threshold in comparison: "
    f"{best['threshold']:.2f}"
)

print()

print(
    f"Accuracy  : "
    f"{best['accuracy'] * 100:.2f}%"
)

print(
    f"Precision : "
    f"{best['precision'] * 100:.2f}%"
)

print(
    f"Recall    : "
    f"{best['recall'] * 100:.2f}%"
)

print(
    f"F1        : "
    f"{best['f1'] * 100:.2f}%"
)

print()

print(
    f"FP        : "
    f"{int(best['fp'])}"
)

print(
    f"FN        : "
    f"{int(best['fn'])}"
)

print()

print(
    f"Saved: {OUTPUT_PATH}"
)

print()

print("=" * 70)