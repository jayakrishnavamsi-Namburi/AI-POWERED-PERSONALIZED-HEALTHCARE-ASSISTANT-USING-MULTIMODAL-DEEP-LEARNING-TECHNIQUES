# import os
# import json
# import numpy as np
# import tensorflow as tf
# from tensorflow.keras.preprocessing import image


# # ============================================================
# # MRI BRAIN TUMOR PREDICTION
# # EfficientNetB0 - Trained Model
# # ============================================================

# MODEL_PATH = "models/best_mri_efficientnet.keras"
# CLASS_NAMES_PATH = "models/class_names_v2.json"

# IMAGE_SIZE = (224, 224)


# # ============================================================
# # LOAD MODEL
# # ============================================================

# print("=" * 70)
# print("MRI BRAIN TUMOR PREDICTION")
# print("EfficientNetB0")
# print("=" * 70)

# print("\nLoading trained model...")

# if not os.path.exists(MODEL_PATH):
#     print(f"\nERROR: Model not found:")
#     print(MODEL_PATH)
#     exit()

# model = tf.keras.models.load_model(MODEL_PATH)

# print("Model loaded successfully!")


# # ============================================================
# # LOAD CLASS NAMES
# # ============================================================

# if not os.path.exists(CLASS_NAMES_PATH):
#     print(f"\nERROR: Class names file not found:")
#     print(CLASS_NAMES_PATH)
#     exit()

# with open(CLASS_NAMES_PATH, "r") as f:
#     class_names = json.load(f)

# # Handle both possible JSON formats
# if isinstance(class_names, dict):
#     # Example:
#     # {"0": "glioma", "1": "meningioma", ...}
#     class_names = [
#         class_names[str(i)]
#         for i in range(len(class_names))
#     ]

# print("\nClasses:")
# for i, name in enumerate(class_names):
#     print(f"  {i}: {name}")


# # ============================================================
# # PREDICT FUNCTION
# # ============================================================

# def predict_mri(image_path):

#     print("\n" + "=" * 70)
#     print("PROCESSING MRI IMAGE")
#     print("=" * 70)

#     if not os.path.exists(image_path):
#         print("\nERROR: Image file not found.")
#         return

#     try:

#         # ----------------------------------------------------
#         # Load image
#         # ----------------------------------------------------

#         img = image.load_img(
#             image_path,
#             target_size=IMAGE_SIZE,
#             color_mode="rgb"
#         )

#         # ----------------------------------------------------
#         # Convert image to array
#         # ----------------------------------------------------

#         img_array = image.img_to_array(img)

#         # ----------------------------------------------------
#         # Add batch dimension
#         # ----------------------------------------------------

#         img_array = np.expand_dims(img_array, axis=0)

#         # ----------------------------------------------------
#         # EfficientNet preprocessing
#         #
#         # IMPORTANT:
#         # EfficientNetB0 in tf.keras includes its preprocessing
#         # internally, so we keep pixel values in [0,255].
#         # ----------------------------------------------------

#         # ----------------------------------------------------
#         # Prediction
#         # ----------------------------------------------------

#         predictions = model.predict(
#             img_array,
#             verbose=0
#         )

#         probabilities = predictions[0]

#         predicted_index = np.argmax(probabilities)

#         predicted_class = class_names[predicted_index]

#         confidence = probabilities[predicted_index] * 100

#         # ----------------------------------------------------
#         # Display result
#         # ----------------------------------------------------

#         print("\nMRI IMAGE:")
#         print(f"  {image_path}")

#         print("\nPREDICTION RESULT")
#         print("-" * 70)

#         print(f"Predicted Class : {predicted_class.upper()}")
#         print(f"Confidence      : {confidence:.2f}%")

#         print("\nCLASS PROBABILITIES")
#         print("-" * 70)

#         # Sort probabilities from highest to lowest
#         sorted_indices = np.argsort(probabilities)[::-1]

#         for index in sorted_indices:

#             class_name = class_names[index]
#             probability = probabilities[index] * 100

#             print(
#                 f"{class_name:<15} : {probability:>6.2f}%"
#             )

#         print("-" * 70)

#         # ----------------------------------------------------
#         # Simple interpretation
#         # ----------------------------------------------------

#         print("\nMODEL OUTPUT")

#         if predicted_class.lower() == "notumor":
#             print("Result: No tumor class predicted.")
#         else:
#             print(
#                 f"Result: {predicted_class.upper()} class predicted."
#             )

#         print(
#             "\nNOTE: This is an AI model prediction and "
#             "should not be used as a medical diagnosis."
#         )

#         print("=" * 70)

#     except Exception as e:

#         print("\nERROR while processing image:")
#         print(str(e))


# # ============================================================
# # MAIN PROGRAM
# # ============================================================

# if __name__ == "__main__":

#     print("\nEnter the path of the MRI image.")
#     print("Example:")
#     print(r"G:\capstoreproject\MRI\test_mri.jpg")

#     image_path = input("\nMRI Image Path: ").strip()

#     # Remove quotation marks if user pasted a quoted path
#     image_path = image_path.strip('"').strip("'")

#     predict_mri(image_path)



import os
import sys
import json
import numpy as np
import tensorflow as tf
from tensorflow.keras.preprocessing import image


# ============================================================
# MRI BRAIN TUMOR PREDICTION
# EfficientNetB0 - Trained Model
# Backend Integration Version
# ============================================================

BASE_DIR = os.path.dirname(
    os.path.abspath(__file__)
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH = os.path.join(
    BASE_DIR,
    "best_mri_efficientnet.keras"
)

CLASS_NAMES_PATH = os.path.join(
    BASE_DIR,
    "class_names_v2.json"
)

IMAGE_SIZE = (224, 224)


# ============================================================
# JSON RESPONSE HELPER
# ============================================================

def output_json(data):
    """
    Send ONLY JSON to stdout.
    Node.js will parse this output.
    """
    print(
        json.dumps(
            data,
            ensure_ascii=False
        )
    )


# ============================================================
# LOAD MODEL
# ============================================================

try:

    if not os.path.exists(MODEL_PATH):

        output_json({
            "success": False,
            "error": "MRI model not found.",
            "modelPath": MODEL_PATH
        })

        sys.exit(1)

    model = tf.keras.models.load_model(
        MODEL_PATH
    )

except Exception as e:

    output_json({
        "success": False,
        "error": "Failed to load MRI model.",
        "details": str(e)
    })

    sys.exit(1)


# ============================================================
# LOAD CLASS NAMES
# ============================================================

try:

    if not os.path.exists(
        CLASS_NAMES_PATH
    ):

        output_json({
            "success": False,
            "error": "Class names file not found.",
            "classNamesPath": CLASS_NAMES_PATH
        })

        sys.exit(1)

    with open(
        CLASS_NAMES_PATH,
        "r"
    ) as f:

        class_names = json.load(f)


    # --------------------------------------------------------
    # Support dictionary format
    # --------------------------------------------------------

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


    if not isinstance(
        class_names,
        list
    ):

        raise ValueError(
            "Invalid class_names_v2.json format."
        )


except Exception as e:

    output_json({
        "success": False,
        "error": "Failed to load class names.",
        "details": str(e)
    })

    sys.exit(1)


# ============================================================
# MRI PREDICTION
# ============================================================

def predict_mri(image_path):

    # --------------------------------------------------------
    # Validate image
    # --------------------------------------------------------

    if not image_path:

        return {
            "success": False,
            "error": "MRI image path is required."
        }


    if not os.path.exists(image_path):

        return {
            "success": False,
            "error": "MRI image file not found.",
            "imagePath": image_path
        }


    try:

        # ====================================================
        # LOAD IMAGE
        # ====================================================

        img = image.load_img(
            image_path,
            target_size=IMAGE_SIZE,
            color_mode="rgb"
        )


        # ====================================================
        # IMAGE → ARRAY
        # ====================================================

        img_array = image.img_to_array(
            img
        )


        # ====================================================
        # BATCH DIMENSION
        # ====================================================

        img_array = np.expand_dims(
            img_array,
            axis=0
        )


        # ====================================================
        # MODEL PREDICTION
        # ====================================================

        predictions = model.predict(
            img_array,
            verbose=0
        )


        probabilities = predictions[0]


        # ----------------------------------------------------
        # Handle model output
        # ----------------------------------------------------

        probabilities = np.asarray(
            probabilities,
            dtype=np.float32
        )


        # ----------------------------------------------------
        # If output is not normalized
        # ----------------------------------------------------

        if (
            np.any(probabilities < 0)
            or
            np.any(probabilities > 1)
            or
            not np.isclose(
                np.sum(probabilities),
                1.0,
                atol=0.01
            )
        ):

            probabilities = tf.nn.softmax(
                probabilities
            ).numpy()


        # ====================================================
        # PREDICTED CLASS
        # ====================================================

        predicted_index = int(
            np.argmax(
                probabilities
            )
        )


        if predicted_index >= len(
            class_names
        ):

            return {
                "success": False,
                "error":
                    "Model class index does not match class names."
            }


        predicted_class = str(
            class_names[
                predicted_index
            ]
        )


        confidence = float(
            probabilities[
                predicted_index
            ]
        )


        # ====================================================
        # ALL CLASS PROBABILITIES
        # ====================================================

        class_probabilities = {}


        for index, class_name in enumerate(
            class_names
        ):

            class_probabilities[
                str(class_name)
            ] = round(
                float(
                    probabilities[index]
                ),
                6
            )


        # ====================================================
        # SORTED PREDICTIONS
        # ====================================================

        sorted_indices = np.argsort(
            probabilities
        )[::-1]


        top_predictions = []


        for index in sorted_indices:

            top_predictions.append({

                "class":
                    str(
                        class_names[index]
                    ),

                "probability":
                    round(
                        float(
                            probabilities[index]
                        ),
                        6
                    ),

                "confidence":
                    round(
                        float(
                            probabilities[index]
                            * 100
                        ),
                        2
                    )
            })


        # ====================================================
        # SIMPLE RESULT TYPE
        # ====================================================

        if predicted_class.lower() == "notumor":

            result_type = "No Tumor Class"

        else:

            result_type = "Tumor Class"


        # ====================================================
        # FINAL JSON
        # ====================================================

        return {

            "success": True,

            "image": {
                "filename":
                    os.path.basename(
                        image_path
                    )
            },

            "prediction": {
                "class":
                    predicted_class,

                "classIndex":
                    predicted_index,

                "confidence":
                    round(
                        confidence,
                        6
                    ),

                "confidencePercent":
                    round(
                        confidence * 100,
                        2
                    ),

                "resultType":
                    result_type
            },

            "probabilities":
                class_probabilities,

            "topPredictions":
                top_predictions,

            "model": {
                "name":
                    "MRI EfficientNetB0",

                "modelFile":
                    os.path.basename(
                        MODEL_PATH
                    ),

                "imageSize":
                    "224x224",

                "classes":
                    class_names
            },

            "disclaimer":
                "Research/demo AI prediction only. Not a clinical diagnosis."

        }


    except Exception as e:

        return {

            "success": False,

            "error":
                "MRI image prediction failed.",

            "details":
                str(e)

        }


# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":

    # --------------------------------------------------------
    # Node.js passes image path as argument
    #
    # python predict_mri.py image.jpg
    # --------------------------------------------------------

    if len(sys.argv) < 2:

        output_json({

            "success": False,

            "error":
                "MRI image path argument is required.",

            "usage":
                "python predict_mri.py <image_path>"

        })

        sys.exit(1)


    image_path = sys.argv[1]

    # Remove quotes if supplied
    image_path = image_path.strip(
        '"'
    ).strip(
        "'"
    )


    result = predict_mri(
        image_path
    )


    output_json(
        result
    )


    # --------------------------------------------------------
    # Return failure status to Node
    # --------------------------------------------------------

    if not result.get(
        "success",
        False
    ):

        sys.exit(1)

    sys.exit(0)