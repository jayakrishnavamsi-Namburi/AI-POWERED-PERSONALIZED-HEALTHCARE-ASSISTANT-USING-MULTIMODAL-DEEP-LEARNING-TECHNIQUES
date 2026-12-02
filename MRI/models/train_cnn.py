import os
import json
import numpy as np
import tensorflow as tf
import matplotlib.pyplot as plt

from tensorflow.keras import layers, models
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint, ReduceLROnPlateau
from sklearn.metrics import classification_report, confusion_matrix
import seaborn as sns


# ============================================================
# 1. CONFIGURATION
# ============================================================

DATASET_DIR = "dataset"

TRAIN_DIR = os.path.join(DATASET_DIR, "Training")
TEST_DIR = os.path.join(DATASET_DIR, "Testing")

MODEL_DIR = "models"

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
EPOCHS = 30
SEED = 42

BEST_MODEL_PATH = os.path.join(MODEL_DIR, "best_mri_cnn.keras")
FINAL_MODEL_PATH = os.path.join(MODEL_DIR, "mri_cnn_final.keras")

CLASS_NAMES_PATH = os.path.join(MODEL_DIR, "class_names.json")

TRAINING_GRAPH_PATH = os.path.join(MODEL_DIR, "training_history.png")
CONFUSION_MATRIX_PATH = os.path.join(MODEL_DIR, "confusion_matrix.png")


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


print("=" * 60)
print("MRI BRAIN TUMOR CLASSIFICATION - CNN")
print("=" * 60)

print(f"\nTraining directory : {TRAIN_DIR}")
print(f"Testing directory  : {TEST_DIR}")
print(f"Image size         : {IMG_SIZE}")
print(f"Batch size         : {BATCH_SIZE}")
print(f"Epochs             : {EPOCHS}")


# ============================================================
# 4. LOAD TRAINING DATA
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
# 5. LOAD VALIDATION DATA
# ============================================================

print("Loading validation dataset...")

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
# 6. LOAD TESTING DATA
# ============================================================

print("Loading testing dataset...")

test_dataset = tf.keras.utils.image_dataset_from_directory(
    TEST_DIR,
    labels="inferred",
    label_mode="categorical",
    image_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    shuffle=False
)


# ============================================================
# 7. CLASS NAMES
# ============================================================

class_names = train_dataset.class_names

NUM_CLASSES = len(class_names)

print("\n" + "=" * 60)
print("CLASS INFORMATION")
print("=" * 60)

print("Classes:", class_names)
print("Number of classes:", NUM_CLASSES)

if NUM_CLASSES != 4:
    print(
        "\nWARNING: Expected 4 classes "
        "(glioma, meningioma, notumor, pituitary)."
    )


# ============================================================
# 8. SAVE CLASS NAMES
# ============================================================

with open(CLASS_NAMES_PATH, "w") as file:
    json.dump(class_names, file, indent=4)

print(f"\nClass names saved to: {CLASS_NAMES_PATH}")


# ============================================================
# 9. PERFORMANCE OPTIMIZATION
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
# 10. DATA AUGMENTATION
# ============================================================

data_augmentation = tf.keras.Sequential(
    [
        layers.RandomFlip(
            "horizontal"
        ),

        layers.RandomRotation(
            0.05
        ),

        layers.RandomZoom(
            0.10
        ),

        layers.RandomContrast(
            0.10
        )
    ],
    name="data_augmentation"
)


# ============================================================
# 11. BUILD CNN MODEL
# ============================================================

print("\nBuilding CNN model...")

model = models.Sequential(
    [

        # Input
        layers.Input(
            shape=(224, 224, 3)
        ),

        # Data augmentation
        data_augmentation,

        # Normalize pixel values
        layers.Rescaling(
            1.0 / 255
        ),

        # ====================================================
        # CNN BLOCK 1
        # ====================================================

        layers.Conv2D(
            32,
            (3, 3),
            activation="relu",
            padding="same"
        ),

        layers.BatchNormalization(),

        layers.MaxPooling2D(
            (2, 2)
        ),

        # ====================================================
        # CNN BLOCK 2
        # ====================================================

        layers.Conv2D(
            64,
            (3, 3),
            activation="relu",
            padding="same"
        ),

        layers.BatchNormalization(),

        layers.MaxPooling2D(
            (2, 2)
        ),

        # ====================================================
        # CNN BLOCK 3
        # ====================================================

        layers.Conv2D(
            128,
            (3, 3),
            activation="relu",
            padding="same"
        ),

        layers.BatchNormalization(),

        layers.MaxPooling2D(
            (2, 2)
        ),

        # ====================================================
        # CNN BLOCK 4
        # ====================================================

        layers.Conv2D(
            256,
            (3, 3),
            activation="relu",
            padding="same"
        ),

        layers.BatchNormalization(),

        layers.MaxPooling2D(
            (2, 2)
        ),

        # ====================================================
        # CLASSIFICATION HEAD
        # ====================================================

        layers.GlobalAveragePooling2D(),

        layers.Dense(
            256,
            activation="relu"
        ),

        layers.Dropout(
            0.50
        ),

        layers.Dense(
            NUM_CLASSES,
            activation="softmax"
        )
    ],

    name="MRI_Brain_Tumor_CNN"
)


# ============================================================
# 12. DISPLAY MODEL
# ============================================================

print("\n" + "=" * 60)
print("CNN MODEL ARCHITECTURE")
print("=" * 60)

model.summary()


# ============================================================
# 13. COMPILE MODEL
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
# 14. CALLBACKS
# ============================================================

early_stopping = EarlyStopping(
    monitor="val_loss",
    patience=7,
    restore_best_weights=True,
    verbose=1
)


model_checkpoint = ModelCheckpoint(
    BEST_MODEL_PATH,
    monitor="val_accuracy",
    save_best_only=True,
    verbose=1
)


reduce_lr = ReduceLROnPlateau(
    monitor="val_loss",
    factor=0.5,
    patience=3,
    min_lr=1e-7,
    verbose=1
)


callbacks = [
    early_stopping,
    model_checkpoint,
    reduce_lr
]


# ============================================================
# 15. TRAIN CNN
# ============================================================

print("\n" + "=" * 60)
print("STARTING CNN TRAINING")
print("=" * 60)

history = model.fit(
    train_dataset,
    validation_data=validation_dataset,
    epochs=EPOCHS,
    callbacks=callbacks
)


# ============================================================
# 16. SAVE FINAL MODEL
# ============================================================

model.save(
    FINAL_MODEL_PATH
)

print("\nFinal model saved to:")
print(FINAL_MODEL_PATH)

print("\nBest model saved to:")
print(BEST_MODEL_PATH)


# ============================================================
# 17. TRAINING HISTORY
# ============================================================

acc = history.history["accuracy"]
val_acc = history.history["val_accuracy"]

loss = history.history["loss"]
val_loss = history.history["val_loss"]

epochs_range = range(1, len(acc) + 1)


# ============================================================
# 18. ACCURACY GRAPH
# ============================================================

plt.figure(figsize=(10, 6))

plt.plot(
    epochs_range,
    acc,
    label="Training Accuracy"
)

plt.plot(
    epochs_range,
    val_acc,
    label="Validation Accuracy"
)

plt.xlabel("Epoch")
plt.ylabel("Accuracy")

plt.title(
    "MRI CNN Training and Validation Accuracy"
)

plt.legend()

plt.grid(True)

plt.tight_layout()

plt.savefig(
    TRAINING_GRAPH_PATH,
    dpi=300
)

plt.show()


# ============================================================
# 19. LOSS GRAPH
# ============================================================

LOSS_GRAPH_PATH = os.path.join(
    MODEL_DIR,
    "training_loss.png"
)

plt.figure(figsize=(10, 6))

plt.plot(
    epochs_range,
    loss,
    label="Training Loss"
)

plt.plot(
    epochs_range,
    val_loss,
    label="Validation Loss"
)

plt.xlabel("Epoch")
plt.ylabel("Loss")

plt.title(
    "MRI CNN Training and Validation Loss"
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
# 20. LOAD BEST MODEL
# ============================================================

print("\nLoading best model...")

best_model = tf.keras.models.load_model(
    BEST_MODEL_PATH
)


# ============================================================
# 21. TEST DATASET EVALUATION
# ============================================================

print("\n" + "=" * 60)
print("EVALUATING ON TEST DATASET")
print("=" * 60)

test_loss, test_accuracy = best_model.evaluate(
    test_dataset,
    verbose=1
)

print("\nTest Loss     :", round(test_loss, 4))
print("Test Accuracy :", round(test_accuracy * 100, 2), "%")


# ============================================================
# 22. GENERATE PREDICTIONS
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
# 23. GET TRUE LABELS
# ============================================================

true_classes = np.concatenate(
    [
        np.argmax(labels.numpy(), axis=1)
        for images, labels in test_dataset
    ]
)


# ============================================================
# 24. CLASSIFICATION REPORT
# ============================================================

print("\n" + "=" * 60)
print("CLASSIFICATION REPORT")
print("=" * 60)

report = classification_report(
    true_classes,
    predicted_classes,
    target_names=class_names,
    digits=4
)

print(report)


# ============================================================
# 25. CONFUSION MATRIX
# ============================================================

cm = confusion_matrix(
    true_classes,
    predicted_classes
)

print("\n" + "=" * 60)
print("CONFUSION MATRIX")
print("=" * 60)

print(cm)


# ============================================================
# 26. PLOT CONFUSION MATRIX
# ============================================================

plt.figure(figsize=(8, 6))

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
    "MRI Brain Tumor CNN Confusion Matrix"
)

plt.tight_layout()

plt.savefig(
    CONFUSION_MATRIX_PATH,
    dpi=300
)

plt.show()


# ============================================================
# 27. FINAL RESULTS
# ============================================================

print("\n" + "=" * 60)
print("TRAINING COMPLETED SUCCESSFULLY")
print("=" * 60)

print(
    f"\nFinal Test Accuracy: "
    f"{test_accuracy * 100:.2f}%"
)

print(
    f"\nBest Model:"
)

print(
    BEST_MODEL_PATH
)

print(
    "\nFinal Model:"
)

print(
    FINAL_MODEL_PATH
)

print(
    "\nClass Names:"
)

print(
    CLASS_NAMES_PATH
)

print(
    "\nTraining Accuracy Graph:"
)

print(
    TRAINING_GRAPH_PATH
)

print(
    "\nTraining Loss Graph:"
)

print(
    LOSS_GRAPH_PATH
)

print(
    "\nConfusion Matrix:"
)

print(
    CONFUSION_MATRIX_PATH
)

print("\n" + "=" * 60)