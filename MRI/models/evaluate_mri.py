import os
import json
import numpy as np
import tensorflow as tf
import matplotlib.pyplot as plt

from tensorflow.keras.preprocessing.image import ImageDataGenerator

from sklearn.metrics import (
    roc_curve,
    auc,
    precision_recall_curve,
    average_precision_score,
    classification_report
)

from sklearn.preprocessing import label_binarize


# ============================================================
# CONFIGURATION
# ============================================================

MODEL_PATH = "models/best_mri_efficientnet.keras"
CLASS_NAMES_PATH = "models/class_names_v2.json"

TEST_DIR = "dataset/Testing"

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 32

OUTPUT_DIR = "models/evaluation_results"

os.makedirs(
    OUTPUT_DIR,
    exist_ok=True
)


# ============================================================
# HEADER
# ============================================================

print("=" * 75)
print("MRI BRAIN TUMOR MODEL EVALUATION")
print("EfficientNetB0 - ROC-AUC + Precision-Recall")
print("=" * 75)


# ============================================================
# LOAD MODEL
# ============================================================

print("\nLoading trained model...")

if not os.path.exists(MODEL_PATH):

    print("\nERROR: Model not found:")
    print(MODEL_PATH)
    exit()

model = tf.keras.models.load_model(
    MODEL_PATH
)

print("Model loaded successfully!")


# ============================================================
# LOAD CLASS NAMES
# ============================================================

if not os.path.exists(CLASS_NAMES_PATH):

    print("\nERROR: Class names file not found:")
    print(CLASS_NAMES_PATH)
    exit()

with open(
    CLASS_NAMES_PATH,
    "r"
) as f:

    class_names = json.load(f)


if isinstance(class_names, dict):

    class_names = [
        class_names[str(i)]
        for i in range(len(class_names))
    ]


NUM_CLASSES = len(class_names)


print("\nClasses:")

for i, name in enumerate(class_names):

    print(
        f"{i}: {name}"
    )


# ============================================================
# LOAD TEST DATASET
# ============================================================

print("\nLoading test dataset...")

# ============================================================
# LOAD TEST DATASET
# ============================================================

print("\nLoading test dataset...")

test_datagen = ImageDataGenerator()

test_generator = test_datagen.flow_from_directory(

    TEST_DIR,

    target_size=IMAGE_SIZE,

    batch_size=BATCH_SIZE,

    class_mode="categorical",

    shuffle=False
)

print(
    f"\nTest images: "
    f"{test_generator.samples}"
)

test_generator = test_datagen.flow_from_directory(

    TEST_DIR,

    target_size=IMAGE_SIZE,

    batch_size=BATCH_SIZE,

    class_mode="categorical",

    shuffle=False
)


print(
    f"\nTest images: "
    f"{test_generator.samples}"
)


# ============================================================
# PREDICTIONS
# ============================================================

print("\nGenerating predictions...")

predictions = model.predict(
    test_generator,
    verbose=1
)

y_score = predictions

y_true = test_generator.classes


# ============================================================
# ONE-HOT ENCODE TRUE LABELS
# ============================================================

y_true_binary = label_binarize(
    y_true,
    classes=np.arange(NUM_CLASSES)
)


# ============================================================
# ROC CURVE
# ============================================================

print("\n" + "=" * 75)
print("ROC-AUC RESULTS")
print("=" * 75)


roc_auc_scores = {}

fpr = {}
tpr = {}

for i in range(NUM_CLASSES):

    fpr[i], tpr[i], _ = roc_curve(
        y_true_binary[:, i],
        y_score[:, i]
    )

    roc_auc_scores[i] = auc(
        fpr[i],
        tpr[i]
    )


# Macro-average ROC

all_fpr = np.unique(
    np.concatenate(
        [
            fpr[i]
            for i in range(NUM_CLASSES)
        ]
    )
)

mean_tpr = np.zeros_like(
    all_fpr
)

for i in range(NUM_CLASSES):

    mean_tpr += np.interp(
        all_fpr,
        fpr[i],
        tpr[i]
    )

mean_tpr /= NUM_CLASSES

macro_auc = auc(
    all_fpr,
    mean_tpr
)


# ============================================================
# PRINT ROC RESULTS
# ============================================================

for i, name in enumerate(
    class_names
):

    print(
        f"{name:<15} "
        f"AUC: {roc_auc_scores[i]:.4f}"
    )


print(
    f"\nMacro-Average AUC: "
    f"{macro_auc:.4f}"
)


# ============================================================
# PLOT ROC CURVE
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
            f"(AUC = {roc_auc_scores[i]:.3f})"
        )
    )


plt.plot(
    all_fpr,
    mean_tpr,
    linestyle="--",
    linewidth=2,
    label=(
        f"Macro Average "
        f"(AUC = {macro_auc:.3f})"
    )
)


plt.plot(
    [0, 1],
    [0, 1],
    linestyle=":"
)


plt.xlabel(
    "False Positive Rate"
)

plt.ylabel(
    "True Positive Rate"
)

plt.title(
    "EfficientNetB0 MRI Multiclass ROC Curve"
)

plt.legend(
    loc="lower right"
)

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()


roc_path = os.path.join(
    OUTPUT_DIR,
    "mri_roc_auc.png"
)

plt.savefig(
    roc_path,
    dpi=300,
    bbox_inches="tight"
)

plt.close()


print(
    f"\nROC curve saved to:"
)

print(
    roc_path
)


# ============================================================
# PRECISION-RECALL CURVE
# ============================================================

print("\n" + "=" * 75)
print("PRECISION-RECALL RESULTS")
print("=" * 75)


precision = {}
recall = {}

average_precision = {}


for i in range(NUM_CLASSES):

    precision[i], recall[i], _ = (
        precision_recall_curve(
            y_true_binary[:, i],
            y_score[:, i]
        )
    )

    average_precision[i] = (
        average_precision_score(
            y_true_binary[:, i],
            y_score[:, i]
        )
    )


# Macro average precision

macro_ap = np.mean(
    list(
        average_precision.values()
    )
)


# ============================================================
# PRINT PR RESULTS
# ============================================================

for i, name in enumerate(
    class_names
):

    print(
        f"{name:<15} "
        f"Average Precision: "
        f"{average_precision[i]:.4f}"
    )


print(
    f"\nMacro-Average Precision: "
    f"{macro_ap:.4f}"
)


# ============================================================
# PLOT PRECISION-RECALL CURVE
# ============================================================

plt.figure(
    figsize=(10, 8)
)


for i, name in enumerate(
    class_names
):

    plt.plot(
        recall[i],
        precision[i],
        linewidth=2,
        label=(
            f"{name.title()} "
            f"(AP = {average_precision[i]:.3f})"
        )
    )


plt.xlabel(
    "Recall"
)

plt.ylabel(
    "Precision"
)

plt.title(
    "EfficientNetB0 MRI Precision-Recall Curves"
)

plt.legend(
    loc="lower left"
)

plt.grid(
    True,
    alpha=0.3
)

plt.tight_layout()


pr_path = os.path.join(
    OUTPUT_DIR,
    "mri_precision_recall.png"
)

plt.savefig(
    pr_path,
    dpi=300,
    bbox_inches="tight"
)

plt.close()


print(
    f"\nPrecision-Recall curve saved to:"
)

print(
    pr_path
)


# ============================================================
# CLASSIFICATION REPORT
# ============================================================

predicted_classes = np.argmax(
    y_score,
    axis=1
)


report = classification_report(
    y_true,
    predicted_classes,
    target_names=class_names,
    digits=4,
    zero_division=0
)


print("\n" + "=" * 75)
print("CLASSIFICATION REPORT")
print("=" * 75)

print(report)


# ============================================================
# SAVE COMPLETE EVALUATION REPORT
# ============================================================

report_path = os.path.join(
    OUTPUT_DIR,
    "mri_evaluation_report.txt"
)


with open(
    report_path,
    "w"
) as f:

    f.write(
        "MRI BRAIN TUMOR MODEL EVALUATION\n"
    )

    f.write(
        "EfficientNetB0\n"
    )

    f.write(
        "=" * 60 + "\n\n"
    )

    f.write(
        f"Test Images: "
        f"{test_generator.samples}\n\n"
    )

    f.write(
        "ROC-AUC RESULTS\n"
    )

    f.write(
        "-" * 60 + "\n"
    )

    for i, name in enumerate(
        class_names
    ):

        f.write(
            f"{name}: "
            f"{roc_auc_scores[i]:.4f}\n"
        )

    f.write(
        f"\nMacro-Average AUC: "
        f"{macro_auc:.4f}\n\n"
    )

    f.write(
        "PRECISION-RECALL RESULTS\n"
    )

    f.write(
        "-" * 60 + "\n"
    )

    for i, name in enumerate(
        class_names
    ):

        f.write(
            f"{name}: "
            f"{average_precision[i]:.4f}\n"
        )

    f.write(
        f"\nMacro-Average Precision: "
        f"{macro_ap:.4f}\n\n"
    )

    f.write(
        "CLASSIFICATION REPORT\n"
    )

    f.write(
        "-" * 60 + "\n"
    )

    f.write(
        report
    )


print(
    f"\nComplete evaluation report saved to:"
)

print(
    report_path
)


# ============================================================
# SAVE NUMERICAL RESULTS
# ============================================================

results_path = os.path.join(
    OUTPUT_DIR,
    "mri_auc_results.json"
)


results = {

    "model": "EfficientNetB0",

    "test_images":
        int(test_generator.samples),

    "roc_auc": {

        class_names[i]:
            float(roc_auc_scores[i])

        for i in range(NUM_CLASSES)
    },

    "macro_auc":
        float(macro_auc),

    "average_precision": {

        class_names[i]:
            float(average_precision[i])

        for i in range(NUM_CLASSES)
    },

    "macro_average_precision":
        float(macro_ap)
}


with open(
    results_path,
    "w"
) as f:

    json.dump(
        results,
        f,
        indent=4
    )


# ============================================================
# COMPLETE
# ============================================================

print("\n" + "=" * 75)

print(
    "MRI MODEL EVALUATION COMPLETED"
)

print("=" * 75)

print("\nGenerated files:")

print(
    f"1. {roc_path}"
)

print(
    f"2. {pr_path}"
)

print(
    f"3. {report_path}"
)

print(
    f"4. {results_path}"
)

print("\n" + "=" * 75)