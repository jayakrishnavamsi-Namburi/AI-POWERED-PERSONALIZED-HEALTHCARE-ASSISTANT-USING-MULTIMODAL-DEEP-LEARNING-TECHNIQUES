import os
import json
import numpy as np
import tensorflow as tf
import matplotlib.pyplot as plt
import seaborn as sns

from tensorflow.keras import layers, models
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras.callbacks import (
    EarlyStopping,
    ModelCheckpoint,
    ReduceLROnPlateau
)

from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score,
    precision_score,
    recall_score,
    f1_score
)


# ============================================================
# 1. CONFIGURATION
# ============================================================

DATASET_DIR = "dataset"

TRAIN_DIR = os.path.join(DATASET_DIR, "Training")
TEST_DIR = os.path.join(DATASET_DIR, "Testing")

MODEL_DIR = "models"

IMG_SIZE = (224, 224)
BATCH_SIZE = 32

INITIAL_EPOCHS = 10
FINE_TUNE_EPOCHS = 15

SEED = 42

BEST_MODEL_PATH = os.path.join(
    MODEL_DIR,
    "best_mri_efficientnet.keras"
)

FINAL_MODEL_PATH = os.path.join(
    MODEL_DIR,
    "mri_efficientnet_final.keras"
)

CLASS_NAMES_PATH = os.path.join(
    MODEL_DIR,
    "class_names_v2.json"
)

ACCURACY_GRAPH_PATH = os.path.join(
    MODEL_DIR,
    "efficientnet_accuracy.png"
)

LOSS_GRAPH_PATH = os.path.join(
    MODEL_DIR,
    "efficientnet_loss.png"
)

CONFUSION_MATRIX_PATH = os.path.join(
    MODEL_DIR,
    "efficientnet_confusion_matrix.png"
)

REPORT_PATH = os.path.join(
    MODEL_DIR,
    "efficientnet_classification_report.txt"
)


# ============================================================
# 2. CREATE MODEL DIRECTORY
# ============================================================

os.makedirs(MODEL_DIR, exist_ok=True)


# ============================================================
# 3. CHECK DATASET
# ============================================================

if not os.path.exists(TRAIN_DIR):
    raise FileNotFoundError(
        f"Training directory not found: {TRAIN_DIR}"
    )

if not os.path.exists(TEST_DIR):
    raise FileNotFoundError(
        f"Testing directory not found: {TEST_DIR}"
    )


# ============================================================
# 4. PRINT INFORMATION
# ============================================================

print("=" * 70)
print("MRI BRAIN TUMOR CLASSIFICATION")
print("MODEL V2 - EFFICIENTNETB0 TRANSFER LEARNING")
print("=" * 70)

print()
print("Training directory :", TRAIN_DIR)
print("Testing directory  :", TEST_DIR)
print("Image size         :", IMG_SIZE)
print("Batch size         :", BATCH_SIZE)
print("Initial epochs     :", INITIAL_EPOCHS)
print("Fine-tune epochs   :", FINE_TUNE_EPOCHS)


# ============================================================
# 5. LOAD TRAINING DATA
# ============================================================

print("\nLoading training dataset...")

train_dataset = tf.keras.utils.image_dataset_from_directory(
    TRAIN_DIR,
    labels="inferred",
    label_mode="categorical",
    validation_split=0.20,
    subset="training",
    seed=SEED,
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    shuffle=True
)


# ============================================================
# 6. LOAD VALIDATION DATA
# ============================================================

print("\nLoading validation dataset...")

validation_dataset = tf.keras.utils.image_dataset_from_directory(
    TRAIN_DIR,
    labels="inferred",
    label_mode="categorical",
    validation_split=0.20,
    subset="validation",
    seed=SEED,
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    shuffle=True
)


# ============================================================
# 7. LOAD TEST DATA
# ============================================================

print("\nLoading testing dataset...")

test_dataset = tf.keras.utils.image_dataset_from_directory(
    TEST_DIR,
    labels="inferred",
    label_mode="categorical",
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    shuffle=False
)


# ============================================================
# 8. CLASS NAMES
# ============================================================

class_names = train_dataset.class_names

NUM_CLASSES = len(class_names)

print("\n" + "=" * 70)
print("CLASS INFORMATION")
print("=" * 70)

print("Classes:", class_names)
print("Number of classes:", NUM_CLASSES)

for index, class_name in enumerate(class_names):
    print(f"{index}: {class_name}")


# ============================================================
# 9. SAVE CLASS NAMES
# ============================================================

with open(CLASS_NAMES_PATH, "w") as file:
    json.dump(class_names, file, indent=4)

print(
    f"\nClass names saved to: {CLASS_NAMES_PATH}"
)


# ============================================================
# 10. DATA PIPELINE OPTIMIZATION
# ============================================================

AUTOTUNE = tf.data.AUTOTUNE

train_dataset = train_dataset.prefetch(
    buffer_size=AUTOTUNE
)

validation_dataset = validation_dataset.prefetch(
    buffer_size=AUTOTUNE
)

test_dataset = test_dataset.prefetch(
    buffer_size=AUTOTUNE
)


# ============================================================
# 11. DATA AUGMENTATION
# ============================================================

data_augmentation = tf.keras.Sequential(
    [
        layers.RandomRotation(
            0.04
        ),

        layers.RandomZoom(
            height_factor=(-0.08, 0.08),
            width_factor=(-0.08, 0.08)
        ),

        layers.RandomContrast(
            0.10
        )
    ],
    name="MRI_Data_Augmentation"
)


# ============================================================
# 12. LOAD EFFICIENTNETB0
# ============================================================

print("\n" + "=" * 70)
print("LOADING EFFICIENTNETB0")
print("=" * 70)

base_model = EfficientNetB0(
    include_top=False,
    weights="imagenet",
    input_shape=(224, 224, 3)
)


# ============================================================
# 13. FREEZE BASE MODEL
# ============================================================

base_model.trainable = False


# ============================================================
# 14. BUILD MODEL
# ============================================================

inputs = layers.Input(
    shape=(224, 224, 3),
    name="MRI_Input"
)

x = data_augmentation(inputs)

x = base_model(
    x,
    training=False
)

x = layers.GlobalAveragePooling2D(
    name="Global_Average_Pooling"
)(x)

x = layers.Dense(
    256,
    activation="relu",
    name="Dense_256"
)(x)

x = layers.BatchNormalization()(x)

x = layers.Dropout(
    0.40,
    name="Dropout"
)(x)

outputs = layers.Dense(
    NUM_CLASSES,
    activation="softmax",
    name="Classification_Output"
)(x)

model = models.Model(
    inputs=inputs,
    outputs=outputs,
    name="MRI_EfficientNetB0"
)


# ============================================================
# 15. DISPLAY MODEL
# ============================================================

print("\n" + "=" * 70)
print("MODEL ARCHITECTURE")
print("=" * 70)

model.summary()


# ============================================================
# 16. COMPILE MODEL - INITIAL TRAINING
# ============================================================

model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.001
    ),

    loss="categorical_crossentropy",

    metrics=[
        "accuracy"
    ]
)


# ============================================================
# 17. CALLBACKS - INITIAL TRAINING
# ============================================================

checkpoint = ModelCheckpoint(
    BEST_MODEL_PATH,
    monitor="val_accuracy",
    save_best_only=True,
    mode="max",
    verbose=1
)

early_stopping = EarlyStopping(
    monitor="val_loss",
    patience=4,
    restore_best_weights=True,
    verbose=1
)

reduce_lr = ReduceLROnPlateau(
    monitor="val_loss",
    factor=0.5,
    patience=2,
    min_lr=1e-7,
    verbose=1
)


callbacks = [
    checkpoint,
    early_stopping,
    reduce_lr
]


# ============================================================
# 18. INITIAL TRAINING
# ============================================================

print("\n" + "=" * 70)
print("PHASE 1 - TRANSFER LEARNING")
print("=" * 70)

history_initial = model.fit(
    train_dataset,
    validation_data=validation_dataset,
    epochs=INITIAL_EPOCHS,
    callbacks=callbacks
)


# ============================================================
# 19. FINE-TUNING
# ============================================================

print("\n" + "=" * 70)
print("PHASE 2 - FINE-TUNING")
print("=" * 70)

base_model.trainable = True


# Keep BatchNormalization layers frozen
for layer in base_model.layers:
    if isinstance(
        layer,
        tf.keras.layers.BatchNormalization
    ):
        layer.trainable = False


# ============================================================
# 20. RECOMPILE FOR FINE-TUNING
# ============================================================

model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=1e-5
    ),

    loss="categorical_crossentropy",

    metrics=[
        "accuracy"
    ]
)


# ============================================================
# 21. FINE-TUNING CALLBACKS
# ============================================================

checkpoint_fine = ModelCheckpoint(
    BEST_MODEL_PATH,
    monitor="val_accuracy",
    save_best_only=True,
    mode="max",
    verbose=1
)

early_stopping_fine = EarlyStopping(
    monitor="val_loss",
    patience=5,
    restore_best_weights=True,
    verbose=1
)

reduce_lr_fine = ReduceLROnPlateau(
    monitor="val_loss",
    factor=0.5,
    patience=2,
    min_lr=1e-8,
    verbose=1
)


fine_callbacks = [
    checkpoint_fine,
    early_stopping_fine,
    reduce_lr_fine
]


# ============================================================
# 22. FINE-TUNE MODEL
# ============================================================

history_fine = model.fit(
    train_dataset,
    validation_data=validation_dataset,
    initial_epoch=len(
        history_initial.history["loss"]
    ),
    epochs=(
        INITIAL_EPOCHS +
        FINE_TUNE_EPOCHS
    ),
    callbacks=fine_callbacks
)


# ============================================================
# 23. COMBINE TRAINING HISTORY
# ============================================================

initial_accuracy = history_initial.history[
    "accuracy"
]

initial_val_accuracy = history_initial.history[
    "val_accuracy"
]

initial_loss = history_initial.history[
    "loss"
]

initial_val_loss = history_initial.history[
    "val_loss"
]


fine_accuracy = history_fine.history[
    "accuracy"
]

fine_val_accuracy = history_fine.history[
    "val_accuracy"
]

fine_loss = history_fine.history[
    "loss"
]

fine_val_loss = history_fine.history[
    "val_loss"
]


all_accuracy = (
    initial_accuracy +
    fine_accuracy
)

all_val_accuracy = (
    initial_val_accuracy +
    fine_val_accuracy
)

all_loss = (
    initial_loss +
    fine_loss
)

all_val_loss = (
    initial_val_loss +
    fine_val_loss
)


# ============================================================
# 24. SAVE FINAL MODEL
# ============================================================

model.save(
    FINAL_MODEL_PATH
)

print("\n" + "=" * 70)
print("MODEL SAVED")
print("=" * 70)

print(
    "\nBest model:"
)

print(
    BEST_MODEL_PATH
)

print(
    "\nFinal model:"
)

print(
    FINAL_MODEL_PATH
)


# ============================================================
# 25. ACCURACY GRAPH
# ============================================================

epochs_range = range(
    1,
    len(all_accuracy) + 1
)

plt.figure(
    figsize=(10, 6)
)

plt.plot(
    epochs_range,
    all_accuracy,
    label="Training Accuracy"
)

plt.plot(
    epochs_range,
    all_val_accuracy,
    label="Validation Accuracy"
)

plt.axvline(
    x=INITIAL_EPOCHS,
    linestyle="--",
    label="Fine-Tuning Start"
)

plt.xlabel(
    "Epoch"
)

plt.ylabel(
    "Accuracy"
)

plt.title(
    "EfficientNetB0 MRI Training and Validation Accuracy"
)

plt.legend()

plt.grid(True)

plt.tight_layout()

plt.savefig(
    ACCURACY_GRAPH_PATH,
    dpi=300
)

plt.show()


# ============================================================
# 26. LOSS GRAPH
# ============================================================

plt.figure(
    figsize=(10, 6)
)

plt.plot(
    epochs_range,
    all_loss,
    label="Training Loss"
)

plt.plot(
    epochs_range,
    all_val_loss,
    label="Validation Loss"
)

plt.axvline(
    x=INITIAL_EPOCHS,
    linestyle="--",
    label="Fine-Tuning Start"
)

plt.xlabel(
    "Epoch"
)

plt.ylabel(
    "Loss"
)

plt.title(
    "EfficientNetB0 MRI Training and Validation Loss"
)

plt.legend()

plt.grid(True)

plt.tight_layout()

plt.savefig(
    LOSS_GRAPH_PATH,
    dpi=300
)

plt.show()


# ============================================================
# 27. LOAD BEST MODEL
# ============================================================

print("\n" + "=" * 70)
print("LOADING BEST MODEL FOR FINAL TEST")
print("=" * 70)

best_model = tf.keras.models.load_model(
    BEST_MODEL_PATH
)


# ============================================================
# 28. TEST MODEL
# ============================================================

print("\nEvaluating test dataset...")

test_loss, test_accuracy = best_model.evaluate(
    test_dataset,
    verbose=1
)


# ============================================================
# 29. PRINT TEST ACCURACY
# ============================================================

print("\n" + "=" * 70)
print("FINAL TEST RESULT")
print("=" * 70)

print(
    f"\nTest Loss     : {test_loss:.4f}"
)

print(
    f"Test Accuracy : {test_accuracy * 100:.2f}%"
)


# ============================================================
# 30. GENERATE PREDICTIONS
# ============================================================

print("\nGenerating predictions...")

predictions = best_model.predict(
    test_dataset,
    verbose=1
)

predicted_classes = np.argmax(
    predictions,
    axis=1
)


# ============================================================
# 31. GET TRUE LABELS
# ============================================================

true_classes = np.concatenate(
    [
        np.argmax(
            labels.numpy(),
            axis=1
        )
        for images, labels in test_dataset
    ]
)


# ============================================================
# 32. BASIC METRICS
# ============================================================

accuracy = accuracy_score(
    true_classes,
    predicted_classes
)

precision = precision_score(
    true_classes,
    predicted_classes,
    average="weighted",
    zero_division=0
)

recall = recall_score(
    true_classes,
    predicted_classes,
    average="weighted",
    zero_division=0
)

f1 = f1_score(
    true_classes,
    predicted_classes,
    average="weighted",
    zero_division=0
)


# ============================================================
# 33. CLASSIFICATION REPORT
# ============================================================

report = classification_report(
    true_classes,
    predicted_classes,
    target_names=class_names,
    digits=4,
    zero_division=0
)


print("\n" + "=" * 70)
print("CLASSIFICATION REPORT")
print("=" * 70)

print(report)


print("\n" + "=" * 70)
print("OVERALL METRICS")
print("=" * 70)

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
# 34. SAVE CLASSIFICATION REPORT
# ============================================================

with open(
    REPORT_PATH,
    "w"
) as file:

    file.write(
        "MRI BRAIN TUMOR CLASSIFICATION\n"
    )

    file.write(
        "EfficientNetB0 Transfer Learning\n\n"
    )

    file.write(
        report
    )

    file.write(
        "\n\nOVERALL METRICS\n"
    )

    file.write(
        f"Accuracy  : {accuracy * 100:.2f}%\n"
    )

    file.write(
        f"Precision : {precision * 100:.2f}%\n"
    )

    file.write(
        f"Recall    : {recall * 100:.2f}%\n"
    )

    file.write(
        f"F1-Score  : {f1 * 100:.2f}%\n"
    )


print(
    f"\nReport saved to: {REPORT_PATH}"
)


# ============================================================
# 35. CONFUSION MATRIX
# ============================================================

cm = confusion_matrix(
    true_classes,
    predicted_classes
)


print("\n" + "=" * 70)
print("CONFUSION MATRIX")
print("=" * 70)

print(cm)


# ============================================================
# 36. PLOT CONFUSION MATRIX
# ============================================================

plt.figure(
    figsize=(8, 6)
)

sns.heatmap(
    cm,
    annot=True,
    fmt="d",
    xticklabels=class_names,
    yticklabels=class_names
)

plt.xlabel(
    "Predicted Class"
)

plt.ylabel(
    "Actual Class"
)

plt.title(
    "EfficientNetB0 MRI Brain Tumor Confusion Matrix"
)

plt.tight_layout()

plt.savefig(
    CONFUSION_MATRIX_PATH,
    dpi=300
)

plt.show()


# ============================================================
# 37. PER-CLASS ACCURACY
# ============================================================

print("\n" + "=" * 70)
print("PER-CLASS RESULTS")
print("=" * 70)

for i, class_name in enumerate(class_names):

    actual_indices = (
        true_classes == i
    )

    class_total = np.sum(
        actual_indices
    )

    class_correct = np.sum(
        predicted_classes[
            actual_indices
        ] == i
    )

    class_accuracy = (
        class_correct /
        class_total
    ) * 100

    print(
        f"{class_name:15s}: "
        f"{class_correct}/{class_total} "
        f"({class_accuracy:.2f}%)"
    )


# ============================================================
# 38. FINAL OUTPUT
# ============================================================

print("\n" + "=" * 70)
print("EFFICIENTNETB0 TRAINING COMPLETED")
print("=" * 70)

print(
    f"\nTest Accuracy : {accuracy * 100:.2f}%"
)

print(
    f"Precision     : {precision * 100:.2f}%"
)

print(
    f"Recall        : {recall * 100:.2f}%"
)

print(
    f"F1-Score      : {f1 * 100:.2f}%"
)

print("\nGenerated files:")

print(
    f"\n1. {BEST_MODEL_PATH}"
)

print(
    f"2. {FINAL_MODEL_PATH}"
)

print(
    f"3. {CLASS_NAMES_PATH}"
)

print(
    f"4. {ACCURACY_GRAPH_PATH}"
)

print(
    f"5. {LOSS_GRAPH_PATH}"
)

print(
    f"6. {CONFUSION_MATRIX_PATH}"
)

print(
    f"7. {REPORT_PATH}"
)

print("\n" + "=" * 70)