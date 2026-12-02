import os
import json
import numpy as np
import tensorflow as tf
import matplotlib.pyplot as plt

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix,
    roc_curve,
    auc,
    precision_recall_curve,
    average_precision_score
)

from sklearn.preprocessing import label_binarize


# ============================================================
# CONFIGURATION
# ============================================================

DATASET_DIR = "dataset"

TEST_DIR = os.path.join(
    DATASET_DIR,
    "Testing"
)

MODEL_PATH = (
    "models/best_mri_efficientnet.keras"
)

CLASS_NAMES_PATH = (
    "models/class_names_v2.json"
)

OUTPUT_DIR = (
    "models/final_evaluation"
)

IMG_SIZE = (224, 224)
BATCH_SIZE = 32


os.makedirs(
    OUTPUT_DIR,
    exist_ok=True
)


# ============================================================
# HEADER
# ============================================================

print("=" * 75)
print("FINAL MRI MODEL EVALUATION")
print("EfficientNetB0")
print("=" * 75)


# ============================================================
# LOAD MODEL
# ============================================================

print("\nLoading best model...")

model = tf.keras.models.load_model(
    MODEL_PATH
)

print("Best model loaded successfully.")


# ============================================================
# LOAD CLASS NAMES
# ============================================================

with open(
    CLASS_NAMES_PATH,
    "r"
) as f:

    class_names = json.load(f)


if isinstance(
    class_names,
    dict
):

    class_names = [
        class_names[str(i)]
        for i in range(
            len(class_names)
        )
    ]


NUM_CLASSES = len(
    class_names
)


print("\nClasses:")

for i, name in enumerate(
    class_names
):

    print(
        f"{i}: {name}"
    )


# ============================================================
# LOAD TEST DATASET
# EXACTLY LIKE TRAINING SCRIPT
# ============================================================

print("\nLoading test dataset...")

test_dataset = (
    tf.keras.utils.image_dataset_from_directory(
        TEST_DIR,
        labels="inferred",
        label_mode="categorical",
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        shuffle=False
    )
)


print(
    f"\nTest images: "
    f"{len(test_dataset.file_paths)}"
)


print(
    "\nDataset class names:"
)

print(
    test_dataset.class_names
)


# ============================================================
# GENERATE PREDICTIONS
# ============================================================

print("\nGenerating predictions...")

predictions = model.predict(
    test_dataset,
    verbose=1
)


# ============================================================
# GET TRUE LABELS
# FROM THE SAME DATASET
# ============================================================

print("\nExtracting true labels...")

true_labels = []

for images, labels in test_dataset:

    true_labels.extend(
        np.argmax(
            labels.numpy(),
            axis=1
        )
    )


true_labels = np.array(
    true_labels
)


# ============================================================
# PREDICTED LABELS
# ============================================================

predicted_labels = np.argmax(
    predictions,
    axis=1
)


# ============================================================
# CHECK DATA
# ============================================================

print("\n" + "=" * 75)
print("DATA CONSISTENCY CHECK")
print("=" * 75)

print(
    "True labels      :",
    len(true_labels)
)

print(
    "Predictions      :",
    len(predicted_labels)
)

print(
    "Prediction shape :",
    predictions.shape
)


if len(true_labels) != len(
    predicted_labels
):

    raise RuntimeError(
        "Number of labels and predictions do not match."
    )


# ============================================================
# ACCURACY
# ============================================================

accuracy = accuracy_score(
    true_labels,
    predicted_labels
)


precision = precision_score(
    true_labels,
    predicted_labels,
    average="weighted",
    zero_division=0
)


recall = recall_score(
    true_labels,
    predicted_labels,
    average="weighted",
    zero_division=0
)


f1 = f1_score(
    true_labels,
    predicted_labels,
    average="weighted",
    zero_division=0
)


# ============================================================
# CONFUSION MATRIX
# ============================================================

cm = confusion_matrix(
    true_labels,
    predicted_labels
)


# ============================================================
# CLASSIFICATION REPORT
# ============================================================

report = classification_report(
    true_labels,
    predicted_labels,
    target_names=class_names,
    digits=4,
    zero_division=0
)


# ============================================================
# PRINT FINAL METRICS
# ============================================================

print("\n" + "=" * 75)
print("FINAL TEST RESULTS")
print("=" * 75)

print(
    f"Accuracy  : {accuracy * 100:.2f}%"
)

print(
    f"Precision : {precision * 100:.2f}%"
)

print(
    f"Recall    : {recall * 100:.2f}%"
)

print(
    f"F1-Score  : {f1 * 100:.2f}%"
)


# ============================================================
# CLASSIFICATION REPORT
# ============================================================

print("\n" + "=" * 75)
print("CLASSIFICATION REPORT")
print("=" * 75)

print(report)


# ============================================================
# CONFUSION MATRIX
# ============================================================

print("\n" + "=" * 75)
print("CONFUSION MATRIX")
print("=" * 75)

print(cm)


# ============================================================
# ROC-AUC
# ============================================================

print("\n" + "=" * 75)
print("ROC-AUC RESULTS")
print("=" * 75)


true_binary = label_binarize(
    true_labels,
    classes=np.arange(
        NUM_CLASSES
    )
)


fpr = {}
tpr = {}
roc_auc = {}


for i in range(
    NUM_CLASSES
):

    fpr[i], tpr[i], _ = (
        roc_curve(
            true_binary[:, i],
            predictions[:, i]
        )
    )

    roc_auc[i] = auc(
        fpr[i],
        tpr[i]
    )


for i, name in enumerate(
    class_names
):

    print(
        f"{name:<15} "
        f"AUC: {roc_auc[i]:.4f}"
    )


macro_auc = np.mean(
    list(
        roc_auc.values()
    )
)


print(
    f"\nMacro-Average AUC: "
    f"{macro_auc:.4f}"
)


# ============================================================
# PRECISION-RECALL
# ============================================================

print("\n" + "=" * 75)
print("PRECISION-RECALL RESULTS")
print("=" * 75)


average_precision = {}


for i in range(
    NUM_CLASSES
):

    precision_curve, recall_curve, _ = (
        precision_recall_curve(
            true_binary[:, i],
            predictions[:, i]
        )
    )

    average_precision[i] = (
        average_precision_score(
            true_binary[:, i],
            predictions[:, i]
        )
    )


for i, name in enumerate(
    class_names
):

    print(
        f"{name:<15} "
        f"AP: "
        f"{average_precision[i]:.4f}"
    )


macro_ap = np.mean(
    list(
        average_precision.values()
    )
)


print(
    f"\nMacro-Average AP: "
    f"{macro_ap:.4f}"
)


# ============================================================
# SAVE ROC CURVE
# ============================================================

plt.figure(
    figsize=(10, 8)
)


for i, name in enumerate(
    class_names
):

    plt.plot(
        fpr[i],
        tpr[i],
        linewidth=2,
        label=(
            f"{name.title()} "
            f"(AUC={roc_auc[i]:.3f})"
        )
    )


plt.plot(
    [0, 1],
    [0, 1],
    linestyle="--"
)


plt.xlabel(
    "False Positive Rate"
)

plt.ylabel(
    "True Positive Rate"
)

plt.title(
    "EfficientNetB0 MRI ROC-AUC Curve"
)

plt.legend()

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()


roc_path = os.path.join(
    OUTPUT_DIR,
    "final_mri_roc_auc.png"
)


plt.savefig(
    roc_path,
    dpi=300,
    bbox_inches="tight"
)

plt.close()


# ============================================================
# SAVE PR CURVE
# ============================================================

plt.figure(
    figsize=(10, 8)
)


for i, name in enumerate(
    class_names
):

    precision_curve, recall_curve, _ = (
        precision_recall_curve(
            true_binary[:, i],
            predictions[:, i]
        )
    )

    plt.plot(
        recall_curve,
        precision_curve,
        linewidth=2,
        label=(
            f"{name.title()} "
            f"(AP={average_precision[i]:.3f})"
        )
    )


plt.xlabel(
    "Recall"
)

plt.ylabel(
    "Precision"
)

plt.title(
    "EfficientNetB0 MRI Precision-Recall Curve"
)

plt.legend()

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()


pr_path = os.path.join(
    OUTPUT_DIR,
    "final_mri_precision_recall.png"
)


plt.savefig(
    pr_path,
    dpi=300,
    bbox_inches="tight"
)

plt.close()


# ============================================================
# SAVE CONFUSION MATRIX
# ============================================================

plt.figure(
    figsize=(8, 7)
)


plt.imshow(
    cm,
    interpolation="nearest"
)


plt.title(
    "EfficientNetB0 MRI Confusion Matrix"
)

plt.colorbar()


tick_marks = np.arange(
    NUM_CLASSES
)


plt.xticks(
    tick_marks,
    class_names,
    rotation=45
)

plt.yticks(
    tick_marks,
    class_names
)


threshold = cm.max() / 2


for i in range(
    NUM_CLASSES
):

    for j in range(
        NUM_CLASSES
    ):

        plt.text(
            j,
            i,
            str(cm[i, j]),
            horizontalalignment="center",
            color=(
                "white"
                if cm[i, j] > threshold
                else "black"
            )
        )


plt.ylabel(
    "Actual Class"
)

plt.xlabel(
    "Predicted Class"
)

plt.tight_layout()


cm_path = os.path.join(
    OUTPUT_DIR,
    "final_mri_confusion_matrix.png"
)


plt.savefig(
    cm_path,
    dpi=300,
    bbox_inches="tight"
)

plt.close()


# ============================================================
# SAVE TEXT REPORT
# ============================================================

report_path = os.path.join(
    OUTPUT_DIR,
    "final_mri_results.txt"
)


with open(
    report_path,
    "w"
) as f:

    f.write(
        "MRI BRAIN TUMOR CLASSIFICATION\n"
    )

    f.write(
        "EfficientNetB0\n"
    )

    f.write(
        "=" * 65 + "\n\n"
    )

    f.write(
        f"Test Images: "
        f"{len(true_labels)}\n\n"
    )

    f.write(
        "OVERALL METRICS\n"
    )

    f.write(
        "-" * 65 + "\n"
    )

    f.write(
        f"Accuracy  : "
        f"{accuracy * 100:.2f}%\n"
    )

    f.write(
        f"Precision : "
        f"{precision * 100:.2f}%\n"
    )

    f.write(
        f"Recall    : "
        f"{recall * 100:.2f}%\n"
    )

    f.write(
        f"F1-Score  : "
        f"{f1 * 100:.2f}%\n\n"
    )

    f.write(
        "ROC-AUC\n"
    )

    f.write(
        "-" * 65 + "\n"
    )

    for i, name in enumerate(
        class_names
    ):

        f.write(
            f"{name}: "
            f"{roc_auc[i]:.4f}\n"
        )

    f.write(
        f"\nMacro-Average AUC: "
        f"{macro_auc:.4f}\n\n"
    )

    f.write(
        "AVERAGE PRECISION\n"
    )

    f.write(
        "-" * 65 + "\n"
    )

    for i, name in enumerate(
        class_names
    ):

        f.write(
            f"{name}: "
            f"{average_precision[i]:.4f}\n"
        )

    f.write(
        f"\nMacro-Average AP: "
        f"{macro_ap:.4f}\n\n"
    )

    f.write(
        "CLASSIFICATION REPORT\n"
    )

    f.write(
        "-" * 65 + "\n"
    )

    f.write(
        report
    )

    f.write(
        "\n\nCONFUSION MATRIX\n"
    )

    f.write(
        str(cm)
    )


# ============================================================
# FINAL OUTPUT
# ============================================================

print("\n" + "=" * 75)
print("FINAL EVALUATION COMPLETED")
print("=" * 75)

print("\nGenerated files:")

print(
    f"1. {roc_path}"
)

print(
    f"2. {pr_path}"
)

print(
    f"3. {cm_path}"
)

print(
    f"4. {report_path}"
)

print("\n" + "=" * 75)