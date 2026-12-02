import os
import json
import tempfile

import numpy as np
import streamlit as st
import tensorflow as tf
import matplotlib.pyplot as plt

from tensorflow.keras.preprocessing import image


# ============================================================
# CONFIGURATION
# ============================================================

MODEL_PATH = "models/best_mri_efficientnet.keras"
CLASS_NAMES_PATH = "models/class_names_v2.json"

IMAGE_SIZE = (224, 224)


# ============================================================
# PAGE CONFIG
# ============================================================

st.set_page_config(
    page_title="MRI Brain Tumor Analysis",
    page_icon="🧠",
    layout="wide"
)


# ============================================================
# CUSTOM CSS
# ============================================================

st.markdown(
    """
    <style>

    .main-title {
        font-size: 38px;
        font-weight: 700;
        text-align: center;
        margin-bottom: 5px;
    }

    .subtitle {
        text-align: center;
        font-size: 17px;
        margin-bottom: 30px;
    }

    .result-box {
        padding: 20px;
        border-radius: 12px;
        border: 1px solid #ddd;
        text-align: center;
        margin-top: 15px;
    }

    .prediction {
        font-size: 30px;
        font-weight: 700;
    }

    .confidence {
        font-size: 22px;
        margin-top: 8px;
    }

    .section-title {
        font-size: 24px;
        font-weight: 650;
        margin-top: 20px;
        margin-bottom: 15px;
    }

    .warning {
        padding: 15px;
        border-radius: 10px;
        border: 1px solid #ddd;
        margin-top: 25px;
    }

    </style>
    """,
    unsafe_allow_html=True
)


# ============================================================
# LOAD MODEL
# ============================================================

@st.cache_resource
def load_model():

    return tf.keras.models.load_model(
        MODEL_PATH
    )


# ============================================================
# LOAD CLASS NAMES
# ============================================================

@st.cache_data
def load_class_names():

    with open(
        CLASS_NAMES_PATH,
        "r"
    ) as f:

        names = json.load(f)

    if isinstance(names, dict):

        names = [
            names[str(i)]
            for i in range(len(names))
        ]

    return names


# ============================================================
# FIND EFFICIENTNET MODEL
# ============================================================

def get_efficientnet(model):

    for layer in model.layers:

        if isinstance(layer, tf.keras.Model):

            if "efficientnet" in layer.name.lower():

                return layer

    return None


# ============================================================
# FIND LAST FEATURE LAYER
# ============================================================

def get_last_feature_layer(efficientnet):

    for layer in reversed(
        efficientnet.layers
    ):

        try:

            if len(layer.output.shape) == 4:

                return layer

        except Exception:

            continue

    return None


# ============================================================
# CREATE GRAD-CAM MODEL
# ============================================================

def create_gradcam_model(model):

    efficientnet = get_efficientnet(
        model
    )

    if efficientnet is None:

        return None

    last_layer = get_last_feature_layer(
        efficientnet
    )

    if last_layer is None:

        return None

    grad_model = tf.keras.models.Model(
        inputs=efficientnet.input,
        outputs=[
            last_layer.output,
            efficientnet.output
        ]
    )

    return grad_model


# ============================================================
# GRAD-CAM
# ============================================================

def make_gradcam_heatmap(
    img_array,
    predicted_index,
    grad_model
):

    with tf.GradientTape() as tape:

        conv_outputs, predictions = (
            grad_model(
                img_array,
                training=False
            )
        )

        class_output = predictions[
            :,
            predicted_index
        ]

    gradients = tape.gradient(
        class_output,
        conv_outputs
    )

    pooled_gradients = tf.reduce_mean(
        gradients,
        axis=(1, 2)
    )

    conv_outputs = conv_outputs[0]

    pooled_gradients = pooled_gradients[0]

    heatmap = tf.reduce_sum(
        conv_outputs *
        pooled_gradients,
        axis=-1
    )

    heatmap = tf.maximum(
        heatmap,
        0
    )

    max_value = tf.reduce_max(
        heatmap
    )

    if max_value > 0:

        heatmap /= max_value

    return heatmap.numpy()


# ============================================================
# PREDICTION
# ============================================================

def predict_image(
    model,
    uploaded_file
):

    img = image.load_img(
        uploaded_file,
        target_size=IMAGE_SIZE,
        color_mode="rgb"
    )

    img_array = image.img_to_array(
        img
    )

    img_array = np.expand_dims(
        img_array,
        axis=0
    )

    predictions = model.predict(
        img_array,
        verbose=0
    )[0]

    predicted_index = int(
        np.argmax(predictions)
    )

    return (
        img,
        img_array,
        predictions,
        predicted_index
    )


# ============================================================
# HEADER
# ============================================================

st.markdown(
    '<div class="main-title">'
    '🧠 MRI Brain Tumor Analysis'
    '</div>',
    unsafe_allow_html=True
)

st.markdown(
    '<div class="subtitle">'
    'EfficientNetB0-based MRI image classification '
    'with Explainable AI'
    '</div>',
    unsafe_allow_html=True
)


# ============================================================
# LOAD RESOURCES
# ============================================================

try:

    model = load_model()

    class_names = load_class_names()

    grad_model = create_gradcam_model(
        model
    )

except Exception as e:

    st.error(
        f"Failed to load model: {e}"
    )

    st.stop()


# ============================================================
# SIDEBAR
# ============================================================

with st.sidebar:

    st.header("MRI Analysis")

    st.write(
        "Upload an MRI image to analyze it "
        "using the trained EfficientNetB0 model."
    )

    st.divider()

    st.write("**Model:** EfficientNetB0")

    st.write("**Input Size:** 224 × 224")

    st.write("**Classes:**")

    for name in class_names:

        st.write(
            f"• {name.title()}"
        )


# ============================================================
# FILE UPLOAD
# ============================================================

st.markdown(
    '<div class="section-title">'
    'Upload MRI Scan'
    '</div>',
    unsafe_allow_html=True
)

uploaded_file = st.file_uploader(
    "Choose an MRI image",
    type=[
        "jpg",
        "jpeg",
        "png"
    ]
)


# ============================================================
# ANALYZE
# ============================================================

if uploaded_file is not None:

    st.divider()

    # --------------------------------------------------------
    # Display uploaded MRI
    # --------------------------------------------------------

    col1, col2 = st.columns(
        [1, 1]
    )

    with col1:

        st.subheader(
            "Uploaded MRI"
        )

        st.image(
            uploaded_file,
            use_container_width=True
        )


    # --------------------------------------------------------
    # Analyze button
    # --------------------------------------------------------

    with col2:

        st.subheader(
            "Analysis"
        )

        analyze = st.button(
            "🔍 Analyze MRI",
            type="primary",
            use_container_width=True
        )


        if analyze:

            with st.spinner(
                "Analyzing MRI..."
            ):

                # ------------------------------------------------
                # Save uploaded file temporarily
                # ------------------------------------------------

                suffix = os.path.splitext(
                    uploaded_file.name
                )[1]

                with tempfile.NamedTemporaryFile(
                    delete=False,
                    suffix=suffix
                ) as tmp:

                    tmp.write(
                        uploaded_file.getbuffer()
                    )

                    temp_path = tmp.name


                try:

                    # --------------------------------------------
                    # Prediction
                    # --------------------------------------------

                    (
                        img,
                        img_array,
                        predictions,
                        predicted_index
                    ) = predict_image(
                        model,
                        temp_path
                    )

                    predicted_class = (
                        class_names[
                            predicted_index
                        ]
                    )

                    confidence = (
                        predictions[
                            predicted_index
                        ] * 100
                    )


                    # --------------------------------------------
                    # Result
                    # --------------------------------------------

                    st.success(
                        "MRI analysis completed."
                    )

                    st.markdown(
                        '<div class="result-box">'
                        f'<div class="prediction">'
                        f'{predicted_class.upper()}'
                        f'</div>'
                        f'<div class="confidence">'
                        f'Confidence: '
                        f'{confidence:.2f}%'
                        f'</div>'
                        '</div>',
                        unsafe_allow_html=True
                    )


                    # --------------------------------------------
                    # Probability chart
                    # --------------------------------------------

                    st.markdown(
                        '<div class="section-title">'
                        'Class Probabilities'
                        '</div>',
                        unsafe_allow_html=True
                    )

                    for i, name in enumerate(
                        class_names
                    ):

                        probability = (
                            predictions[i] * 100
                        )

                        st.write(
                            f"**{name.title()}** "
                            f"{probability:.2f}%"
                        )

                        st.progress(
                            float(
                                predictions[i]
                            )
                        )


                    # --------------------------------------------
                    # Grad-CAM
                    # --------------------------------------------

                    st.markdown(
                        '<div class="section-title">'
                        'Explainable AI — Grad-CAM'
                        '</div>',
                        unsafe_allow_html=True
                    )

                    if grad_model is not None:

                        heatmap = (
                            make_gradcam_heatmap(
                                img_array,
                                predicted_index,
                                grad_model
                            )
                        )


                        # Resize heatmap
                        heatmap = tf.image.resize(
                            heatmap[
                                ...,
                                np.newaxis
                            ],
                            (
                                img.height,
                                img.width
                            )
                        ).numpy().squeeze()


                        # Original image
                        original_array = np.array(
                            img
                        )


                        # ----------------------------------------
                        # Create figure
                        # ----------------------------------------

                        fig = plt.figure(
                            figsize=(15, 5)
                        )


                        # Original
                        ax1 = fig.add_subplot(
                            1,
                            3,
                            1
                        )

                        ax1.imshow(
                            original_array
                        )

                        ax1.set_title(
                            "Original MRI"
                        )

                        ax1.axis(
                            "off"
                        )


                        # Grad-CAM
                        ax2 = fig.add_subplot(
                            1,
                            3,
                            2
                        )

                        ax2.imshow(
                            original_array
                        )

                        ax2.imshow(
                            heatmap,
                            cmap="jet",
                            alpha=0.5
                        )

                        ax2.set_title(
                            "Grad-CAM Overlay"
                        )

                        ax2.axis(
                            "off"
                        )


                        # Heatmap
                        ax3 = fig.add_subplot(
                            1,
                            3,
                            3
                        )

                        ax3.imshow(
                            heatmap,
                            cmap="jet"
                        )

                        ax3.set_title(
                            "Activation Heatmap"
                        )

                        ax3.axis(
                            "off"
                        )


                        fig.suptitle(
                            f"Prediction: "
                            f"{predicted_class.upper()} "
                            f"({confidence:.2f}%)"
                        )

                        fig.tight_layout()


                        st.pyplot(
                            fig
                        )

                        plt.close(
                            fig
                        )


                    # --------------------------------------------
                    # Medical disclaimer
                    # --------------------------------------------

                    st.markdown(
                        """
                        <div class="warning">

                        ⚠️ <b>Important:</b><br>

                        This system provides an AI-based
                        image classification result for
                        research and educational purposes.
                        It is not a medical diagnosis and
                        should not replace evaluation by a
                        qualified medical professional.

                        </div>
                        """,
                        unsafe_allow_html=True
                    )


                finally:

                    # Delete temporary file
                    if os.path.exists(
                        temp_path
                    ):

                        os.remove(
                            temp_path
                        )


else:

    st.info(
        "Upload an MRI image above to begin analysis."
    )