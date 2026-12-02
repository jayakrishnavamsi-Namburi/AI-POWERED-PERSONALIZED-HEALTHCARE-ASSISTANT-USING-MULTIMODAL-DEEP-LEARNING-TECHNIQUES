import os
import json
import numpy as np
import tensorflow as tf
import matplotlib.pyplot as plt

from tensorflow.keras.preprocessing import image


# ============================================================
# CONFIGURATION
# ============================================================

MODEL_PATH = "models/best_mri_efficientnet.keras"
CLASS_NAMES_PATH = "models/class_names_v2.json"

IMAGE_SIZE = (224, 224)

OUTPUT_DIR = "models/gradcam_results"

os.makedirs(OUTPUT_DIR, exist_ok=True)


# ============================================================
# LOAD MODEL
# ============================================================

print("=" * 70)
print("MRI BRAIN TUMOR - GRAD-CAM EXPLAINABLE AI")
print("EfficientNetB0")
print("=" * 70)

print("\nLoading model...")

model = tf.keras.models.load_model(MODEL_PATH)

print("Model loaded successfully!")


# ============================================================
# LOAD CLASS NAMES
# ============================================================

with open(CLASS_NAMES_PATH, "r") as f:
    class_names = json.load(f)

if isinstance(class_names, dict):
    class_names = [
        class_names[str(i)]
        for i in range(len(class_names))
    ]

print("\nClasses:")

for i, name in enumerate(class_names):
    print(f"{i}: {name}")


# ============================================================
# FIND EFFICIENTNET BASE MODEL
# ============================================================

efficientnet_model = None

for layer in model.layers:

    if isinstance(layer, tf.keras.Model):
        if "efficientnet" in layer.name.lower():
            efficientnet_model = layer
            break

if efficientnet_model is None:
    print("\nERROR: EfficientNet model not found.")
    exit()

print("\nEfficientNet layer found:")
print(efficientnet_model.name)


# ============================================================
# FIND LAST CONVOLUTIONAL LAYER
# ============================================================

last_conv_layer = None

for layer in reversed(efficientnet_model.layers):

    try:
        output_shape = layer.output.shape

        if len(output_shape) == 4:
            last_conv_layer = layer
            break

    except Exception:
        continue


if last_conv_layer is None:

    print("\nERROR: Could not find convolutional layer.")
    exit()


print("Grad-CAM target layer:")
print(last_conv_layer.name)


# ============================================================
# CREATE GRAD-CAM MODEL
# ============================================================

grad_model = tf.keras.models.Model(
    inputs=efficientnet_model.input,
    outputs=[
        last_conv_layer.output,
        efficientnet_model.output
    ]
)


# ============================================================
# GRAD-CAM FUNCTION
# ============================================================

def make_gradcam_heatmap(img_array, predicted_index):

    with tf.GradientTape() as tape:

        conv_outputs, predictions = grad_model(
            img_array,
            training=False
        )

        class_output = predictions[:, predicted_index]

    gradients = tape.gradient(
        class_output,
        conv_outputs
    )

    # Average gradients across spatial dimensions
    pooled_gradients = tf.reduce_mean(
        gradients,
        axis=(1, 2)
    )

    conv_outputs = conv_outputs[0]

    pooled_gradients = pooled_gradients[0]

    # Weight feature maps using gradients
    heatmap = tf.reduce_sum(
        conv_outputs * pooled_gradients,
        axis=-1
    )

    # ReLU
    heatmap = tf.maximum(
        heatmap,
        0
    )

    # Normalize
    max_value = tf.reduce_max(heatmap)

    if max_value != 0:

        heatmap /= max_value

    return heatmap.numpy()


# ============================================================
# PROCESS MRI IMAGE
# ============================================================

def analyze_mri(image_path):

    print("\n" + "=" * 70)
    print("PROCESSING MRI")
    print("=" * 70)

    if not os.path.exists(image_path):

        print("\nERROR: Image not found.")

        return


    # --------------------------------------------------------
    # Load original image
    # --------------------------------------------------------

    original_img = image.load_img(
        image_path,
        color_mode="rgb"
    )

    original_array = np.array(
        original_img
    )


    # --------------------------------------------------------
    # Resize for EfficientNet
    # --------------------------------------------------------

    img = image.load_img(
        image_path,
        target_size=IMAGE_SIZE,
        color_mode="rgb"
    )

    img_array = image.img_to_array(img)

    img_array = np.expand_dims(
        img_array,
        axis=0
    )


    # --------------------------------------------------------
    # Prediction
    # --------------------------------------------------------

    predictions = model.predict(
        img_array,
        verbose=0
    )[0]

    predicted_index = int(
        np.argmax(predictions)
    )

    predicted_class = class_names[
        predicted_index
    ]

    confidence = (
        predictions[predicted_index] * 100
    )


    # --------------------------------------------------------
    # Display prediction
    # --------------------------------------------------------

    print("\nPREDICTION")
    print("-" * 70)

    print(
        f"Predicted Class : {predicted_class.upper()}"
    )

    print(
        f"Confidence      : {confidence:.2f}%"
    )


    print("\nCLASS PROBABILITIES")
    print("-" * 70)

    sorted_indices = np.argsort(
        predictions
    )[::-1]

    for index in sorted_indices:

        print(
            f"{class_names[index]:<15} : "
            f"{predictions[index] * 100:6.2f}%"
        )


    # --------------------------------------------------------
    # Generate Grad-CAM
    # --------------------------------------------------------

    print("\nGenerating Grad-CAM...")

    heatmap = make_gradcam_heatmap(
        img_array,
        predicted_index
    )


    # --------------------------------------------------------
    # Resize heatmap
    # --------------------------------------------------------

    heatmap = tf.image.resize(
        heatmap[..., np.newaxis],
        (
            original_array.shape[0],
            original_array.shape[1]
        )
    ).numpy().squeeze()


    # --------------------------------------------------------
    # Create visualization
    # --------------------------------------------------------

    plt.figure(
        figsize=(15, 5)
    )


    # --------------------------------------------------------
    # Original MRI
    # --------------------------------------------------------

    plt.subplot(1, 3, 1)

    plt.imshow(
        original_array
    )

    plt.title(
        "Original MRI"
    )

    plt.axis("off")


    # --------------------------------------------------------
    # Heatmap
    # --------------------------------------------------------

    plt.subplot(1, 3, 2)

    plt.imshow(
        original_array
    )

    plt.imshow(
        heatmap,
        cmap="jet",
        alpha=0.5
    )

    plt.title(
        f"Grad-CAM\n{predicted_class.upper()}"
    )

    plt.axis("off")


    # --------------------------------------------------------
    # Heatmap only
    # --------------------------------------------------------

    plt.subplot(1, 3, 3)

    plt.imshow(
        heatmap,
        cmap="jet"
    )

    plt.title(
        "Activation Heatmap"
    )

    plt.axis("off")


    plt.suptitle(
        f"EfficientNetB0 MRI Analysis\n"
        f"Prediction: {predicted_class.upper()} "
        f"({confidence:.2f}%)"
    )

    plt.tight_layout()


    # --------------------------------------------------------
    # Save result
    # --------------------------------------------------------

    output_path = os.path.join(
        OUTPUT_DIR,
        "gradcam_result.png"
    )

    plt.savefig(
        output_path,
        dpi=200,
        bbox_inches="tight"
    )

    print("\nGrad-CAM saved to:")

    print(output_path)


    # --------------------------------------------------------
    # Show result
    # --------------------------------------------------------

    plt.show()


    print("\n" + "=" * 70)

    print("GRAD-CAM ANALYSIS COMPLETED")

    print("=" * 70)

    print(
        f"Prediction : {predicted_class.upper()}"
    )

    print(
        f"Confidence : {confidence:.2f}%"
    )

    print(
        f"Saved      : {output_path}"
    )

    print("=" * 70)


# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":

    print("\nEnter MRI image path.")

    print(
        r"Example: "
        r"C:\Users\jayak\OneDrive\Desktop\250f2c53630e8ed64750391d0ae46f_gallery.jpeg"
    )

    image_path = input(
        "\nMRI Image Path: "
    ).strip()

    # Remove quotes from copied Windows paths
    image_path = image_path.strip(
        '"'
    ).strip(
        "'"
    )

    analyze_mri(
        image_path
    )