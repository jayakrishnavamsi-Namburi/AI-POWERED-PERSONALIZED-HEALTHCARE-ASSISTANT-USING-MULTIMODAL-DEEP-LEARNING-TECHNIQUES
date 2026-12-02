import sys
import numpy as np
import onnxruntime as ort

from PIL import Image


# ============================================================
# CONFIG
# ============================================================

MODEL_PATH = "model.onnx"
CLASSES_PATH = "classes.txt"

IMAGE_SIZE = 224


# ============================================================
# LOAD CLASSES
# ============================================================

with open(CLASSES_PATH, "r", encoding="utf-8") as f:
    classes = [
        line.strip()
        for line in f
        if line.strip()
    ]


print("Number of classes:", len(classes))


# ============================================================
# LOAD ONNX MODEL
# ============================================================

session = ort.InferenceSession(
    MODEL_PATH,
    providers=["CPUExecutionProvider"]
)

input_name = session.get_inputs()[0].name

print("Model loaded successfully!")
print("Input:", input_name)


# ============================================================
# IMAGE PREPROCESSING
# ============================================================

def preprocess_image(image_path):

    image = Image.open(
        image_path
    ).convert("RGB")

    image = image.resize(
        (IMAGE_SIZE, IMAGE_SIZE)
    )

    image = np.array(
        image
    ).astype(np.float32)

    # Convert 0-255 → 0-1
    image = image / 255.0

    # ImageNet normalization
    mean = np.array(
        [0.485, 0.456, 0.406],
        dtype=np.float32
    )

    std = np.array(
        [0.229, 0.224, 0.225],
        dtype=np.float32
    )

    image = (
        image - mean
    ) / std

    # HWC → CHW
    image = np.transpose(
        image,
        (2, 0, 1)
    )

    # Add batch dimension
    image = np.expand_dims(
        image,
        axis=0
    )

    return image.astype(
        np.float32
    )


# ============================================================
# PREDICT
# ============================================================

def predict(image_path):

    image = preprocess_image(
        image_path
    )

    outputs = session.run(
        None,
        {
            input_name: image
        }
    )

    probabilities = outputs[0][0]

    # Sort highest → lowest
    indices = np.argsort(
        probabilities
    )[::-1]

    print()
    print("=" * 50)
    print("X-RAY BODY-PART PREDICTION")
    print("=" * 50)

    print("Image:", image_path)

    print()
    print("Top 5 predictions:")

    for rank, index in enumerate(
        indices[:5],
        start=1
    ):

        label = classes[index]

        confidence = (
            probabilities[index] * 100
        )

        print(
            f"{rank}. {label}: "
            f"{confidence:.2f}%"
        )

    best_index = indices[0]

    print()
    print(
        "Predicted Body Part:",
        classes[best_index]
    )

    print(
        "Confidence:",
        f"{probabilities[best_index] * 100:.2f}%"
    )

    print("=" * 50)


# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":

    if len(sys.argv) != 2:

        print(
            "Usage:"
        )

        print(
            'python body_part_classifier.py "image.jpg"'
        )

        sys.exit(1)

    image_path = sys.argv[1]

    predict(
        image_path
    )