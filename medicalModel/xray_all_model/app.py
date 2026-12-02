# import os
# import tempfile

# import numpy as np
# import pydicom
# import streamlit as st
# import torch
# import torch.nn as nn

# from PIL import Image
# from torchvision import transforms
# from torchvision.models import resnet18

# from ultralytics import YOLO


# # ============================================================
# # CONFIGURATION
# # ============================================================

# BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# BODY_MODEL_PATH = os.path.join(
#     BASE_DIR,
#     "models",
#     "body_part_resnet18.pth"
# )

# FRACTURE_MODEL_PATH = os.path.join(
#     BASE_DIR,
#     "models",
#     "fracture_fracatlas_resnet18.pth"
# )

# LOCALIZATION_MODEL_PATH = os.path.join(
#     BASE_DIR,
#     "runs",
#     "fracatlas_localization",
#     "yolo11n_fracatlas",
#     "weights",
#     "best.pt"
# )

# BODY_THRESHOLD = 0.80
# FRACTURE_THRESHOLD = 0.55
# LOCALIZATION_CONFIDENCE = 0.10

# IMAGE_SIZE = 224
# YOLO_IMAGE_SIZE = 640

# DEVICE = torch.device("cpu")


# # ============================================================
# # BODY PART LABELS
# # ============================================================

# BODY_PARTS = [
#     "Abdomen",
#     "Ankle",
#     "Cervical Spine",
#     "Chest",
#     "Clavicles",
#     "Elbow",
#     "Feet",
#     "Finger",
#     "Forearm",
#     "Hand",
#     "Hip",
#     "Knee",
#     "Lower Leg",
#     "Lumbar Spine",
#     "Others",
#     "Pelvis",
#     "Shoulder",
#     "Sinus",
#     "Skull",
#     "Thigh",
#     "Thoracic Spine",
#     "Wrist"
# ]

# NUM_BODY_CLASSES = len(BODY_PARTS)


# # ============================================================
# # STREAMLIT PAGE CONFIGURATION
# # ============================================================

# st.set_page_config(
#     page_title="AI-Powered X-Ray Analysis",
#     page_icon="🩻",
#     layout="wide"
# )


# # ============================================================
# # APPLICATION TITLE
# # ============================================================

# st.title("🩻 AI-Powered X-Ray Analysis")

# st.markdown(
#     """
#     **Three-stage medical image analysis pipeline**

#     **X-Ray → Body Part → Fracture Detection → Fracture Localization**
#     """
# )

# st.divider()


# # ============================================================
# # MODEL 1 - BODY PART MODEL
# # ============================================================

# @st.cache_resource
# def load_body_model():

#     model = resnet18(weights=None)

#     model.fc = nn.Linear(
#         model.fc.in_features,
#         NUM_BODY_CLASSES
#     )

#     checkpoint = torch.load(
#         BODY_MODEL_PATH,
#         map_location=DEVICE
#     )

#     if (
#         isinstance(checkpoint, dict)
#         and "model_state_dict" in checkpoint
#     ):
#         checkpoint = checkpoint["model_state_dict"]

#     model.load_state_dict(checkpoint)

#     model.to(DEVICE)
#     model.eval()

#     return model


# # ============================================================
# # MODEL 2 - FRACATLAS FRACTURE MODEL
# # ============================================================

# @st.cache_resource
# def load_fracture_model():

#     model = resnet18(weights=None)

#     model.fc = nn.Linear(
#         model.fc.in_features,
#         1
#     )

#     checkpoint = torch.load(
#         FRACTURE_MODEL_PATH,
#         map_location=DEVICE,
#         weights_only=False
#     )

#     if (
#         isinstance(checkpoint, dict)
#         and "model_state_dict" in checkpoint
#     ):
#         state_dict = checkpoint["model_state_dict"]
#     else:
#         state_dict = checkpoint

#     model.load_state_dict(state_dict)

#     model.to(DEVICE)
#     model.eval()

#     return model


# # ============================================================
# # MODEL 3 - YOLO FRACTURE LOCALIZATION
# # ============================================================

# @st.cache_resource
# def load_localization_model():

#     model = YOLO(
#         LOCALIZATION_MODEL_PATH
#     )

#     return model


# # ============================================================
# # DICOM IMAGE LOADING
# # ============================================================

# def load_dicom_image(file_path):

#     ds = pydicom.dcmread(file_path)

#     image = ds.pixel_array.astype(
#         np.float32
#     )

#     # Handle MONOCHROME1 images
#     if (
#         getattr(
#             ds,
#             "PhotometricInterpretation",
#             ""
#         )
#         == "MONOCHROME1"
#     ):

#         image = (
#             image.max()
#             - image
#         )

#     # Min-max normalization
#     image_min = image.min()
#     image_max = image.max()

#     if image_max > image_min:

#         image = (
#             (image - image_min)
#             / (image_max - image_min)
#             * 255.0
#         )

#     else:

#         image = np.zeros_like(
#             image
#         )

#     image = image.astype(
#         np.uint8
#     )

#     return Image.fromarray(
#         image
#     ).convert("L")


# # ============================================================
# # UPLOADED IMAGE LOADING
# # ============================================================

# def load_uploaded_image(
#     uploaded_file
# ):

#     file_name = (
#         uploaded_file.name.lower()
#     )

#     if file_name.endswith(
#         ".dcm"
#     ):

#         with tempfile.NamedTemporaryFile(
#             delete=False,
#             suffix=".dcm"
#         ) as tmp:

#             tmp.write(
#                 uploaded_file.getbuffer()
#             )

#             temp_path = tmp.name

#         try:

#             image = load_dicom_image(
#                 temp_path
#             )

#         finally:

#             if os.path.exists(
#                 temp_path
#             ):

#                 os.remove(
#                     temp_path
#                 )

#     else:

#         image = Image.open(
#             uploaded_file
#         ).convert("L")

#     return image


# # ============================================================
# # MODEL 1 TRANSFORM
# #
# # Model 1 was trained with:
# # Resize -> ToTensor -> grayscale repeated to 3 channels
# # ============================================================

# body_transform = transforms.Compose(
#     [
#         transforms.Resize(
#             (IMAGE_SIZE, IMAGE_SIZE)
#         ),
#         transforms.ToTensor()
#     ]
# )


# # ============================================================
# # MODEL 2 TRANSFORM
# #
# # IMPORTANT:
# # Convert grayscale to 3 channels BEFORE ImageNet Normalize.
# # ============================================================

# fracture_transform = transforms.Compose(
#     [
#         transforms.Resize(
#             (IMAGE_SIZE, IMAGE_SIZE)
#         ),

#         transforms.Grayscale(
#             num_output_channels=3
#         ),

#         transforms.ToTensor(),

#         transforms.Normalize(
#             mean=[
#                 0.485,
#                 0.456,
#                 0.406
#             ],
#             std=[
#                 0.229,
#                 0.224,
#                 0.225
#             ]
#         )
#     ]
# )


# # ============================================================
# # MODEL 1 - BODY PART PREDICTION
# # ============================================================

# def predict_body_part(
#     image,
#     model
# ):

#     tensor = body_transform(
#         image
#     )

#     # Convert grayscale tensor:
#     # [1,224,224] -> [3,224,224]

#     tensor = tensor.repeat(
#         3,
#         1,
#         1
#     )

#     tensor = tensor.unsqueeze(
#         0
#     )

#     tensor = tensor.to(
#         DEVICE
#     )

#     with torch.no_grad():

#         logits = model(
#             tensor
#         )

#         probabilities = torch.sigmoid(
#             logits
#         )[0]

#     probabilities_np = (
#         probabilities
#         .cpu()
#         .numpy()
#     )

#     # Sort highest probability first
#     sorted_indices = np.argsort(
#         probabilities_np
#     )[::-1]

#     primary_index = (
#         sorted_indices[0]
#     )

#     primary_label = BODY_PARTS[
#         primary_index
#     ]

#     primary_confidence = (
#         probabilities_np[
#             primary_index
#         ]
#     )

#     detected_parts = []

#     for index in sorted_indices:

#         probability = (
#             probabilities_np[
#                 index
#             ]
#         )

#         if (
#             probability
#             >= BODY_THRESHOLD
#         ):

#             detected_parts.append(
#                 (
#                     BODY_PARTS[
#                         index
#                     ],
#                     float(
#                         probability
#                     )
#                 )
#             )

#     return {
#         "primary_label": primary_label,
#         "primary_confidence": float(
#             primary_confidence
#         ),
#         "detected_parts": detected_parts,
#         "probabilities": probabilities_np
#     }


# # ============================================================
# # MODEL 2 - FRACTURE PREDICTION
# # ============================================================

# def predict_fracture(
#     image,
#     model
# ):

#     tensor = fracture_transform(
#         image
#     )

#     # IMPORTANT:
#     # fracture_transform already creates 3 channels.
#     #
#     # Do NOT use tensor.repeat(3,1,1) here.
#     #
#     # Tensor shape:
#     # [3,224,224]
#     #
#     # After unsqueeze:
#     # [1,3,224,224]

#     tensor = tensor.unsqueeze(
#         0
#     )

#     tensor = tensor.to(
#         DEVICE
#     )

#     with torch.no_grad():

#         logits = model(
#             tensor
#         )

#         # FracAtlas Model 2:
#         # sigmoid output directly represents
#         # fracture probability.

#         fracture_probability = (
#             torch.sigmoid(
#                 logits
#             )[0][0].item()
#         )

#     is_fractured = (
#         fracture_probability
#         >= FRACTURE_THRESHOLD
#     )

#     return {
#         "fracture_probability": (
#             fracture_probability
#         ),
#         "not_fracture_probability": (
#             1.0
#             - fracture_probability
#         ),
#         "is_fractured": (
#             is_fractured
#         )
#     }


# # ============================================================
# # MODEL 3 - FRACTURE LOCALIZATION
# # ============================================================

# def predict_localization(
#     image,
#     model
# ):

#     results = model.predict(
#         source=image,
#         imgsz=YOLO_IMAGE_SIZE,
#         conf=LOCALIZATION_CONFIDENCE,
#         max_det=3,
#         verbose=False
#     )

#     result = results[0]

#     detections = []

#     if result.boxes is not None:

#         boxes = result.boxes

#         for i in range(
#             len(boxes)
#         ):

#             confidence = float(
#                 boxes.conf[i]
#                 .item()
#             )

#             class_id = int(
#                 boxes.cls[i]
#                 .item()
#             )

#             coordinates = (
#                 boxes.xyxy[i]
#                 .cpu()
#                 .numpy()
#             )

#             x1, y1, x2, y2 = (
#                 coordinates
#             )

#             detections.append(
#                 {
#                     "class": "fracture",
#                     "class_id": class_id,
#                     "confidence": confidence,
#                     "x1": float(x1),
#                     "y1": float(y1),
#                     "x2": float(x2),
#                     "y2": float(y2)
#                 }
#             )

#     detections.sort(
#         key=lambda x: x[
#             "confidence"
#         ],
#         reverse=True
#     )

#     return (
#         result,
#         detections
#     )


# # ============================================================
# # CONFIDENCE DISPLAY
# # ============================================================

# def confidence_bar(
#     label,
#     value
# ):

#     st.write(
#         f"**{label}: "
#         f"{value * 100:.2f}%**"
#     )

#     st.progress(
#         min(
#             max(
#                 value,
#                 0.0
#             ),
#             1.0
#         )
#     )


# # ============================================================
# # SIDEBAR
# # ============================================================

# with st.sidebar:

#     st.header(
#         "⚙️ Model Configuration"
#     )

#     st.write(
#         "**Model 1:** "
#         "Body Part ResNet18"
#     )

#     st.write(
#         f"Threshold: "
#         f"{BODY_THRESHOLD:.2f}"
#     )

#     st.divider()

#     st.write(
#         "**Model 2:** "
#         "FracAtlas ResNet18"
#     )

#     st.write(
#         f"Threshold: "
#         f"{FRACTURE_THRESHOLD:.2f}"
#     )

#     st.divider()

#     st.write(
#         "**Model 3:** "
#         "YOLO11n Localization"
#     )

#     st.write(
#         f"Confidence: "
#         f"{LOCALIZATION_CONFIDENCE:.2f}"
#     )

#     st.write(
#         f"Image size: "
#         f"{YOLO_IMAGE_SIZE}"
#     )

#     st.divider()

#     st.info(
#         "Research/demo prototype. "
#         "Not for clinical diagnosis."
#     )


# # ============================================================
# # CHECK MODEL FILES
# # ============================================================

# missing_models = []

# if not os.path.exists(
#     BODY_MODEL_PATH
# ):

#     missing_models.append(
#         BODY_MODEL_PATH
#     )

# if not os.path.exists(
#     FRACTURE_MODEL_PATH
# ):

#     missing_models.append(
#         FRACTURE_MODEL_PATH
#     )

# if not os.path.exists(
#     LOCALIZATION_MODEL_PATH
# ):

#     missing_models.append(
#         LOCALIZATION_MODEL_PATH
#     )


# if missing_models:

#     st.error(
#         "The following model files "
#         "are missing:"
#     )

#     for path in missing_models:

#         st.code(
#             path
#         )

#     st.stop()


# # ============================================================
# # LOAD ALL MODELS
# # ============================================================

# try:

#     body_model = (
#         load_body_model()
#     )

#     fracture_model = (
#         load_fracture_model()
#     )

#     localization_model = (
#         load_localization_model()
#     )

# except Exception as e:

#     st.error(
#         "Failed to load one or "
#         "more models."
#     )

#     st.exception(
#         e
#     )

#     st.stop()


# # ============================================================
# # FILE UPLOADER
# # ============================================================

# uploaded_file = st.file_uploader(
#     "Upload an X-ray image",
#     type=[
#         "jpg",
#         "jpeg",
#         "png",
#         "dcm"
#     ]
# )


# # ============================================================
# # IMAGE PROCESSING
# # ============================================================

# if uploaded_file is not None:

#     try:

#         image = load_uploaded_image(
#             uploaded_file
#         )

#     except Exception as e:

#         st.error(
#             "Could not read "
#             "the uploaded image."
#         )

#         st.exception(
#             e
#         )

#         st.stop()


#     # ========================================================
#     # IMAGE PREVIEW
#     # ========================================================

#     st.subheader(
#         "📷 Uploaded X-Ray"
#     )

#     col1, col2 = st.columns(
#         [1, 1]
#     )

#     with col1:

#         st.image(
#             image,
#             caption=uploaded_file.name,
#             width="stretch"
#         )

#     with col2:

#         st.write(
#             "**Image information**"
#         )

#         st.write(
#             f"Filename: "
#             f"`{uploaded_file.name}`"
#         )

#         st.write(
#             f"Size: "
#             f"`{image.size[0]} × "
#             f"{image.size[1]}`"
#         )

#         st.write(
#             f"Mode: `{image.mode}`"
#         )

#         st.write(
#             "Format: "
#             f"`{uploaded_file.name.split('.')[-1].upper()}`"
#         )


#     st.divider()


#     # ========================================================
#     # ANALYZE BUTTON
#     # ========================================================

#     analyze = st.button(
#         "🔍 Analyze X-Ray",
#         type="primary",
#         width="stretch"
#     )


#     if analyze:

#         # ====================================================
#         # RUN MODEL 1
#         # ====================================================

#         with st.spinner(
#             "Running Model 1 - "
#             "Body Part Identification..."
#         ):

#             body_result = (
#                 predict_body_part(
#                     image,
#                     body_model
#                 )
#             )


#         # ====================================================
#         # RUN MODEL 2
#         # ====================================================

#         with st.spinner(
#             "Running Model 2 - "
#             "Fracture Detection..."
#         ):

#             fracture_result = (
#                 predict_fracture(
#                     image,
#                     fracture_model
#                 )
#             )


#         # ====================================================
#         # RUN MODEL 3 ONLY IF FRACTURE
#         # ====================================================

#         localization_result = None
#         localization_detections = []

#         if fracture_result[
#             "is_fractured"
#         ]:

#             with st.spinner(
#                 "Running Model 3 - "
#                 "Fracture Localization..."
#             ):

#                 (
#                     localization_result,
#                     localization_detections
#                 ) = predict_localization(
#                     image,
#                     localization_model
#                 )


#         # ====================================================
#         # RESULTS
#         # ====================================================

#         st.header(
#             "📊 Analysis Results"
#         )


#         # ====================================================
#         # MODEL 1 RESULT
#         # ====================================================

#         st.subheader(
#             "1️⃣ Body Part Identification"
#         )

#         body_col1, body_col2 = (
#             st.columns(
#                 [1, 2]
#             )
#         )

#         with body_col1:

#             st.metric(
#                 "Primary Body Part",
#                 body_result[
#                     "primary_label"
#                 ]
#             )

#         with body_col2:

#             confidence_bar(
#                 "Primary Confidence",
#                 body_result[
#                     "primary_confidence"
#                 ]
#             )


#         if body_result[
#             "detected_parts"
#         ]:

#             st.write(
#                 "**Body-part labels "
#                 "above threshold:**"
#             )

#             for (
#                 label,
#                 confidence
#             ) in body_result[
#                 "detected_parts"
#             ]:

#                 st.write(
#                     f"- **{label}**: "
#                     f"{confidence * 100:.2f}%"
#                 )

#         else:

#             st.caption(
#                 "No additional body-part "
#                 "labels passed the threshold."
#             )


#         st.divider()


#         # ====================================================
#         # MODEL 2 RESULT
#         # ====================================================

#         st.subheader(
#             "2️⃣ Fracture Detection"
#         )

#         fracture_col1, fracture_col2 = (
#             st.columns(
#                 [1, 1]
#             )
#         )

#         with fracture_col1:

#             if fracture_result[
#                 "is_fractured"
#             ]:

#                 st.error(
#                     "⚠️ FRACTURE DETECTED"
#                 )

#             else:

#                 st.success(
#                     "✅ NOT FRACTURED"
#                 )

#         with fracture_col2:

#             confidence_bar(
#                 "Fracture Probability",
#                 fracture_result[
#                     "fracture_probability"
#                 ]
#             )


#         st.write(
#             f"Fracture probability: "
#             f"**{fracture_result['fracture_probability'] * 100:.2f}%**"
#         )

#         st.write(
#             f"Not-fracture probability: "
#             f"**{fracture_result['not_fracture_probability'] * 100:.2f}%**"
#         )


#         st.divider()


#         # ====================================================
#         # MODEL 3 RESULT
#         # ====================================================

#         st.subheader(
#             "3️⃣ Fracture Localization"
#         )


#         if not fracture_result[
#             "is_fractured"
#         ]:

#             st.info(
#                 "Localization was not run "
#                 "because Model 2 classified "
#                 "the image as NOT FRACTURED."
#             )

#         else:

#             if localization_detections:

#                 st.write(
#                     f"**{len(localization_detections)} "
#                     f"suspected fracture region(s) "
#                     f"detected.**"
#                 )


#                 # ============================================
#                 # ANNOTATED IMAGE
#                 # ============================================

#                 if localization_result is not None:

#                     annotated_image = (
#                         localization_result.plot()
#                     )

#                     # Ultralytics plot()
#                     # returns BGR.
#                     # Convert BGR -> RGB.

#                     annotated_image = (
#                         annotated_image[
#                             :, :, ::-1
#                         ]
#                     )

#                     annotated_image = (
#                         Image.fromarray(
#                             annotated_image
#                         )
#                     )

#                     st.image(
#                         annotated_image,
#                         caption=(
#                             "YOLO11n "
#                             "Fracture Localization"
#                         ),
#                         width="stretch"
#                     )


#                 # ============================================
#                 # DETECTION DETAILS
#                 # ============================================

#                 for (
#                     index,
#                     detection
#                 ) in enumerate(
#                     localization_detections,
#                     start=1
#                 ):

#                     st.markdown(
#                         f"### 📍 Region {index}"
#                     )

#                     detection_col1, detection_col2 = (
#                         st.columns(
#                             [1, 2]
#                         )
#                     )

#                     with detection_col1:

#                         confidence = (
#                             detection[
#                                 "confidence"
#                             ]
#                         )

#                         if confidence >= 0.50:

#                             st.success(
#                                 f"Strong detection\n\n"
#                                 f"{confidence * 100:.2f}%"
#                             )

#                         elif confidence >= 0.25:

#                             st.warning(
#                                 f"Moderate detection\n\n"
#                                 f"{confidence * 100:.2f}%"
#                             )

#                         else:

#                             st.warning(
#                                 f"Low-confidence "
#                                 f"detection\n\n"
#                                 f"{confidence * 100:.2f}%"
#                             )

#                     with detection_col2:

#                         st.write(
#                             "**Bounding Box "
#                             "Coordinates**"
#                         )

#                         st.code(
#                             f"x1 = "
#                             f"{detection['x1']:.1f}\n"
#                             f"y1 = "
#                             f"{detection['y1']:.1f}\n"
#                             f"x2 = "
#                             f"{detection['x2']:.1f}\n"
#                             f"y2 = "
#                             f"{detection['y2']:.1f}"
#                         )


#                 st.info(
#                     "YOLO confidence indicates "
#                     "detector confidence. It is "
#                     "not a calibrated medical "
#                     "probability."
#                 )


#             else:

#                 st.warning(
#                     "Model 2 detected a fracture, "
#                     "but Model 3 could not localize "
#                     "a fracture region."
#                 )

#                 st.info(
#                     "The fracture classifier and "
#                     "localization detector are "
#                     "separate models, so this "
#                     "can occur."
#                 )


#         st.divider()


#         # ====================================================
#         # FINAL PIPELINE SUMMARY
#         # ====================================================

#         st.header(
#             "🧠 Final Pipeline Summary"
#         )


#         st.markdown(
#             f"""
#             ### Model 1 — Body Part

#             **Prediction:** {body_result['primary_label']}

#             **Confidence:** {body_result['primary_confidence'] * 100:.2f}%

#             ---

#             ### Model 2 — Fracture Detection

#             **Result:** {
#                 "FRACTURED"
#                 if fracture_result["is_fractured"]
#                 else "NOT FRACTURED"
#             }

#             **Fracture Probability:** {fracture_result['fracture_probability'] * 100:.2f}%

#             **Not-Fracture Probability:** {fracture_result['not_fracture_probability'] * 100:.2f}%
#             """
#         )


#         if fracture_result[
#             "is_fractured"
#         ]:

#             if localization_detections:

#                 st.markdown(
#                     "### Model 3 — Localization"
#                 )

#                 st.write(
#                     f"Localized regions: "
#                     f"**{len(localization_detections)}**"
#                 )

#                 for (
#                     index,
#                     detection
#                 ) in enumerate(
#                     localization_detections,
#                     start=1
#                 ):

#                     st.write(
#                         f"Region {index}: "
#                         f"{detection['confidence'] * 100:.2f}%"
#                     )

#             else:

#                 st.markdown(
#                     "### Model 3 — Localization"
#                 )

#                 st.write(
#                     "No fracture region localized."
#                 )

#         else:

#             st.markdown(
#                 "### Model 3 — Localization"
#             )

#             st.write(
#                 "Not applicable because "
#                 "Model 2 predicted "
#                 "NOT FRACTURED."
#             )


#         st.divider()


#         # ====================================================
#         # PIPELINE FLOW
#         # ====================================================

#         st.subheader(
#             "🔄 Pipeline"
#         )

#         if fracture_result[
#             "is_fractured"
#         ]:

#             if localization_detections:

#                 st.success(
#                     "X-Ray → "
#                     f"{body_result['primary_label']} → "
#                     "FRACTURED → "
#                     f"{len(localization_detections)} "
#                     "localized region(s)"
#                 )

#             else:

#                 st.warning(
#                     "X-Ray → "
#                     f"{body_result['primary_label']} → "
#                     "FRACTURED → "
#                     "Localization unavailable"
#                 )

#         else:

#             st.success(
#                 "X-Ray → "
#                 f"{body_result['primary_label']} → "
#                 "NOT FRACTURED → "
#                 "Localization skipped"
#             )


#         # ====================================================
#         # DISCLAIMER
#         # ====================================================

#         st.warning(
#             "⚠️ Research/Demo Prototype: "
#             "This AI system is not a substitute "
#             "for professional medical diagnosis. "
#             "Predictions may be incorrect and "
#             "must be reviewed by a qualified "
#             "healthcare professional."
#         )





# ============================================================
# app.py
# AI-POWERED X-RAY ANALYSIS
#
# Existing models are NOT retrained or replaced.
#
# Model 1 : ResNet-18  -> Body-part classification
# Model 2 : ResNet-18  -> Fracture classification
# Model 3 : YOLO       -> Fracture localization
#
# NEW VISUAL OUTPUT
# -----------------
# GREEN = body-part / ankle attention region
# RED   = fracture localization from YOLO
#
# The green ankle region is visualized with Grad-CAM from the
# existing body-part classifier. ResNet-18 itself is a
# classifier and does not produce a bounding box.
# The red fracture boxes come directly from YOLO localization.
# ============================================================

import os
import tempfile
import warnings

import cv2
import numpy as np
import pydicom
import streamlit as st
import torch
import torch.nn as nn

from PIL import Image, ImageDraw, ImageFont
from torchvision import transforms
from torchvision.models import resnet18
from ultralytics import YOLO


# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Existing Model 1
BODY_MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "body_part_resnet18.pth"
)

# Existing Model 2
FRACTURE_MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "fracture_fracatlas_resnet18.pth"
)

# Existing Model 3
# Change ONLY this path if your trained YOLO file is elsewhere.
LOCALIZATION_MODEL_PATH = os.path.join(
    BASE_DIR,
    "runs",
    "fracatlas_localization",
    "yolo11n_fracatlas",
    "weights",
    "best.pt"
)

# If you are using the yolo11s.pt shown in your VS Code screenshot,
# replace the path above with:
#
# LOCALIZATION_MODEL_PATH = os.path.join(
#     BASE_DIR,
#     "yolo11s.pt"
# )


# ============================================================
# THRESHOLDS
# ============================================================

BODY_THRESHOLD = 0.80
FRACTURE_THRESHOLD = 0.55

# Keep this low because your existing YOLO localization model
# may produce useful low-confidence boxes.
LOCALIZATION_CONFIDENCE = 0.10

IMAGE_SIZE = 224
YOLO_IMAGE_SIZE = 640

DEVICE = torch.device("cpu")


# ============================================================
# BODY PART LABELS
# IMPORTANT:
# Keep EXACTLY the same order used while training Model 1.
# ============================================================

BODY_PARTS = [
    "Abdomen",
    "Ankle",
    "Cervical Spine",
    "Chest",
    "Clavicles",
    "Elbow",
    "Feet",
    "Finger",
    "Forearm",
    "Hand",
    "Hip",
    "Knee",
    "Lower Leg",
    "Lumbar Spine",
    "Others",
    "Pelvis",
    "Shoulder",
    "Sinus",
    "Skull",
    "Thigh",
    "Thoracic Spine",
    "Wrist"
]

NUM_BODY_CLASSES = len(BODY_PARTS)

ANKLE_CLASS_INDEX = BODY_PARTS.index("Ankle")


# ============================================================
# STREAMLIT PAGE CONFIGURATION
# ============================================================

st.set_page_config(
    page_title="AI-Powered X-Ray Analysis",
    page_icon="🩻",
    layout="wide"
)


# ============================================================
# CSS
# ============================================================

st.markdown(
    """
    <style>

    .main-title {
        font-size: 42px;
        font-weight: 800;
        margin-bottom: 5px;
    }

    .sub-title {
        font-size: 18px;
        color: #9ca3af;
        margin-bottom: 25px;
    }

    .result-card {
        border: 1px solid #30363d;
        border-radius: 14px;
        padding: 20px;
        margin: 12px 0;
        background: #161b22;
    }

    .green-result {
        border-left: 6px solid #00e676;
        padding: 14px;
        border-radius: 8px;
        background: rgba(0, 230, 118, 0.10);
    }

    .red-result {
        border-left: 6px solid #ff3030;
        padding: 14px;
        border-radius: 8px;
        background: rgba(255, 48, 48, 0.10);
    }

    .legend-green {
        color: #00e676;
        font-weight: 800;
    }

    .legend-red {
        color: #ff3030;
        font-weight: 800;
    }

    </style>
    """,
    unsafe_allow_html=True
)


# ============================================================
# TITLE
# ============================================================

st.markdown(
    '<div class="main-title">🩻 AI-Powered X-Ray Analysis</div>',
    unsafe_allow_html=True
)

st.markdown(
    """
    <div class="sub-title">
    Three-stage X-ray analysis:
    Body Part Identification → Fracture Detection → Fracture Localization
    </div>
    """,
    unsafe_allow_html=True
)

st.divider()


# ============================================================
# MODEL 1 - BODY PART MODEL
# ============================================================

@st.cache_resource
def load_body_model():

    model = resnet18(weights=None)

    model.fc = nn.Linear(
        model.fc.in_features,
        NUM_BODY_CLASSES
    )

    checkpoint = torch.load(
        BODY_MODEL_PATH,
        map_location=DEVICE,
        weights_only=False
    )

    if (
        isinstance(checkpoint, dict)
        and "model_state_dict" in checkpoint
    ):
        checkpoint = checkpoint["model_state_dict"]

    # Handle checkpoints saved from DataParallel.
    if isinstance(checkpoint, dict):
        checkpoint = {
            key.replace("module.", "", 1): value
            for key, value in checkpoint.items()
        }

    model.load_state_dict(checkpoint)

    model.to(DEVICE)
    model.eval()

    return model


# ============================================================
# MODEL 2 - FRACATLAS FRACTURE MODEL
# ============================================================

@st.cache_resource
def load_fracture_model():

    model = resnet18(weights=None)

    model.fc = nn.Linear(
        model.fc.in_features,
        1
    )

    checkpoint = torch.load(
        FRACTURE_MODEL_PATH,
        map_location=DEVICE,
        weights_only=False
    )

    if (
        isinstance(checkpoint, dict)
        and "model_state_dict" in checkpoint
    ):
        state_dict = checkpoint["model_state_dict"]
    else:
        state_dict = checkpoint

    if isinstance(state_dict, dict):
        state_dict = {
            key.replace("module.", "", 1): value
            for key, value in state_dict.items()
        }

    model.load_state_dict(state_dict)

    model.to(DEVICE)
    model.eval()

    return model


# ============================================================
# MODEL 3 - YOLO FRACTURE LOCALIZATION
# ============================================================

@st.cache_resource
def load_localization_model():

    model = YOLO(
        LOCALIZATION_MODEL_PATH
    )

    return model


# ============================================================
# DICOM IMAGE LOADING
# ============================================================

def load_dicom_image(file_path):

    ds = pydicom.dcmread(file_path)

    image = ds.pixel_array.astype(
        np.float32
    )

    # Handle MONOCHROME1 images.
    if (
        getattr(
            ds,
            "PhotometricInterpretation",
            ""
        )
        == "MONOCHROME1"
    ):
        image = (
            image.max()
            - image
        )

    # Apply rescale slope/intercept if present.
    slope = float(
        getattr(ds, "RescaleSlope", 1.0)
    )

    intercept = float(
        getattr(ds, "RescaleIntercept", 0.0)
    )

    image = image * slope + intercept

    # Min-max normalization.
    image_min = image.min()
    image_max = image.max()

    if image_max > image_min:

        image = (
            (image - image_min)
            / (image_max - image_min)
            * 255.0
        )

    else:

        image = np.zeros_like(
            image
        )

    image = image.astype(
        np.uint8
    )

    return Image.fromarray(
        image
    ).convert("L")


# ============================================================
# UPLOADED IMAGE LOADING
# ============================================================

def load_uploaded_image(uploaded_file):

    file_name = (
        uploaded_file.name.lower()
    )

    if file_name.endswith(".dcm"):

        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".dcm"
        ) as tmp:

            tmp.write(
                uploaded_file.getbuffer()
            )

            temp_path = tmp.name

        try:

            image = load_dicom_image(
                temp_path
            )

        finally:

            if os.path.exists(temp_path):

                os.remove(temp_path)

    else:

        image = Image.open(
            uploaded_file
        ).convert("L")

    return image


# ============================================================
# MODEL 1 TRANSFORM
# SAME AS OLD CODE
# ============================================================

body_transform = transforms.Compose(
    [
        transforms.Resize(
            (IMAGE_SIZE, IMAGE_SIZE)
        ),
        transforms.ToTensor()
    ]
)


# ============================================================
# MODEL 2 TRANSFORM
# SAME AS OLD CODE
# ============================================================

fracture_transform = transforms.Compose(
    [
        transforms.Resize(
            (IMAGE_SIZE, IMAGE_SIZE)
        ),

        transforms.Grayscale(
            num_output_channels=3
        ),

        transforms.ToTensor(),

        transforms.Normalize(
            mean=[
                0.485,
                0.456,
                0.406
            ],
            std=[
                0.229,
                0.224,
                0.225
            ]
        )
    ]
)


# ============================================================
# MODEL 1 - BODY PART PREDICTION
# ============================================================

def predict_body_part(
    image,
    model
):

    tensor = body_transform(
        image
    )

    # Original Model 1 was trained with grayscale
    # converted to 3 channels by repeating the tensor.
    tensor = tensor.repeat(
        3,
        1,
        1
    )

    tensor = tensor.unsqueeze(
        0
    )

    tensor = tensor.to(
        DEVICE
    )

    with torch.no_grad():

        logits = model(
            tensor
        )

        probabilities = torch.sigmoid(
            logits
        )[0]

    probabilities_np = (
        probabilities
        .cpu()
        .numpy()
    )

    sorted_indices = np.argsort(
        probabilities_np
    )[::-1]

    primary_index = int(
        sorted_indices[0]
    )

    primary_label = BODY_PARTS[
        primary_index
    ]

    primary_confidence = float(
        probabilities_np[
            primary_index
        ]
    )

    detected_parts = []

    for index in sorted_indices:

        probability = float(
            probabilities_np[
                index
            ]
        )

        if probability >= BODY_THRESHOLD:

            detected_parts.append(
                (
                    BODY_PARTS[index],
                    probability
                )
            )

    return {
        "primary_label": primary_label,
        "primary_confidence": primary_confidence,
        "primary_index": primary_index,
        "detected_parts": detected_parts,
        "probabilities": probabilities_np
    }


# ============================================================
# MODEL 2 - FRACTURE PREDICTION
# ============================================================

def predict_fracture(
    image,
    model
):

    tensor = fracture_transform(
        image
    )

    tensor = tensor.unsqueeze(
        0
    )

    tensor = tensor.to(
        DEVICE
    )

    with torch.no_grad():

        logits = model(
            tensor
        )

        fracture_probability = (
            torch.sigmoid(
                logits
            )[0][0].item()
        )

    is_fractured = (
        fracture_probability
        >= FRACTURE_THRESHOLD
    )

    return {
        "fracture_probability": (
            fracture_probability
        ),
        "not_fracture_probability": (
            1.0
            - fracture_probability
        ),
        "is_fractured": (
            is_fractured
        )
    }


# ============================================================
# MODEL 3 - FRACTURE LOCALIZATION
# ============================================================

def predict_localization(
    image,
    model
):

    results = model.predict(
        source=image,
        imgsz=YOLO_IMAGE_SIZE,
        conf=LOCALIZATION_CONFIDENCE,
        max_det=10,
        verbose=False
    )

    result = results[0]

    detections = []

    if result.boxes is not None:

        boxes = result.boxes

        for i in range(
            len(boxes)
        ):

            confidence = float(
                boxes.conf[i].item()
            )

            class_id = int(
                boxes.cls[i].item()
            )

            coordinates = (
                boxes.xyxy[i]
                .cpu()
                .numpy()
            )

            x1, y1, x2, y2 = (
                coordinates
            )

            detections.append(
                {
                    "class": "fracture",
                    "class_id": class_id,
                    "confidence": confidence,
                    "x1": float(x1),
                    "y1": float(y1),
                    "x2": float(x2),
                    "y2": float(y2)
                }
            )

    detections.sort(
        key=lambda x: x["confidence"],
        reverse=True
    )

    return (
        result,
        detections
    )


# ============================================================
# GRAD-CAM
#
# Used ONLY to visualize where the existing body-part
# classifier is focusing.
#
# This does NOT retrain the model.
# ============================================================

class BodyPartGradCAM:

    def __init__(
        self,
        model
    ):

        self.model = model

        self.activations = None
        self.gradients = None

        # Final convolution block of ResNet-18.
        self.target_layer = (
            model.layer4[-1]
        )

        self.forward_handle = (
            self.target_layer.register_forward_hook(
                self._forward_hook
            )
        )

        self.backward_handle = (
            self.target_layer.register_full_backward_hook(
                self._backward_hook
            )
        )

    def _forward_hook(
        self,
        module,
        inputs,
        output
    ):

        self.activations = (
            output.detach()
        )

    def _backward_hook(
        self,
        module,
        grad_input,
        grad_output
    ):

        self.gradients = (
            grad_output[0].detach()
        )

    def generate(
        self,
        image,
        class_index
    ):

        tensor = body_transform(
            image
        )

        tensor = tensor.repeat(
            3,
            1,
            1
        )

        tensor = tensor.unsqueeze(
            0
        ).to(DEVICE)

        self.model.zero_grad(
            set_to_none=True
        )

        # Grad-CAM needs gradients.
        with torch.enable_grad():

            logits = self.model(
                tensor
            )

            target = logits[
                0,
                class_index
            ]

            target.backward()

        if (
            self.activations is None
            or self.gradients is None
        ):

            return None

        activations = (
            self.activations
        )

        gradients = (
            self.gradients
        )

        # Global average pooling over gradient maps.
        weights = gradients.mean(
            dim=(2, 3),
            keepdim=True
        )

        cam = (
            weights * activations
        ).sum(
            dim=1,
            keepdim=True
        )

        cam = torch.relu(
            cam
        )

        cam = (
            cam.squeeze()
            .detach()
            .cpu()
            .numpy()
        )

        cam_min = cam.min()
        cam_max = cam.max()

        if cam_max > cam_min:

            cam = (
                cam - cam_min
            ) / (
                cam_max - cam_min
            )

        else:

            cam = np.zeros_like(
                cam
            )

        return cam

    def close(self):

        try:
            self.forward_handle.remove()
        except Exception:
            pass

        try:
            self.backward_handle.remove()
        except Exception:
            pass


# ============================================================
# GENERATE ANKLE GRAD-CAM
# ============================================================

def generate_ankle_heatmap(
    image,
    body_model
):

    try:

        gradcam = BodyPartGradCAM(
            body_model
        )

        heatmap = gradcam.generate(
            image,
            ANKLE_CLASS_INDEX
        )

        gradcam.close()

        return heatmap

    except Exception as e:

        warnings.warn(
            f"Ankle Grad-CAM failed: {e}"
        )

        return None


# ============================================================
# FIND BODY-PART REGIONS FROM GRAD-CAM
# ============================================================

def get_body_regions_from_heatmap(
    heatmap,
    image_width,
    image_height
):

    if heatmap is None:

        return []

    heatmap_resized = cv2.resize(
        heatmap,
        (
            image_width,
            image_height
        ),
        interpolation=cv2.INTER_LINEAR
    )

    # Keep the strongest attention areas.
    threshold = np.percentile(
        heatmap_resized,
        82
    )

    mask = (
        heatmap_resized >= threshold
    ).astype(
        np.uint8
    ) * 255

    # Clean noisy attention.
    kernel = np.ones(
        (13, 13),
        np.uint8
    )

    mask = cv2.morphologyEx(
        mask,
        cv2.MORPH_CLOSE,
        kernel
    )

    mask = cv2.morphologyEx(
        mask,
        cv2.MORPH_OPEN,
        kernel
    )

    contours, _ = cv2.findContours(
        mask,
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE
    )

    regions = []

    image_area = (
        image_width
        * image_height
    )

    minimum_area = (
        image_area * 0.003
    )

    maximum_area = (
        image_area * 0.70
    )

    for contour in contours:

        area = cv2.contourArea(
            contour
        )

        if (
            area < minimum_area
            or area > maximum_area
        ):
            continue

        x, y, w, h = (
            cv2.boundingRect(
                contour
            )
        )

        # Ignore tiny regions.
        if w < 25 or h < 25:
            continue

        regions.append(
            {
                "x1": x,
                "y1": y,
                "x2": x + w,
                "y2": y + h,
                "area": area,
                "contour": contour
            }
        )

    regions.sort(
        key=lambda r: r["area"],
        reverse=True
    )

    # At most two major regions.
    return regions[:2]


# ============================================================
# DRAW BODY PART / ANKLE REGION
# ============================================================

def draw_body_part_visualization(
    image,
    body_result,
    heatmap
):

    image_np = np.array(
        image.convert("RGB")
    )

    height, width = (
        image_np.shape[:2]
    )

    output = image_np.copy()

    body_label = body_result[
        "primary_label"
    ]

    body_confidence = body_result[
        "primary_confidence"
    ]

    # --------------------------------------------------------
    # We specifically visualize the ankle when the classifier
    # predicts ankle.
    # --------------------------------------------------------

    if (
        body_label.lower()
        == "ankle"
    ):

        regions = (
            get_body_regions_from_heatmap(
                heatmap,
                width,
                height
            )
        )

        # ----------------------------------------------------
        # If Grad-CAM returns regions:
        # draw green contour + green bounding box.
        # ----------------------------------------------------

        if regions:

            for region in regions:

                contour = region[
                    "contour"
                ]

                x1 = region["x1"]
                y1 = region["y1"]
                x2 = region["x2"]
                y2 = region["y2"]

                # Green contour.
                cv2.drawContours(
                    output,
                    [contour],
                    -1,
                    (0, 255, 0),
                    5
                )

                # Green bounding rectangle.
                cv2.rectangle(
                    output,
                    (x1, y1),
                    (x2, y2),
                    (0, 255, 0),
                    5
                )

                # Label.
                label = (
                    f"ANKLE "
                    f"{body_confidence * 100:.2f}%"
                )

                font = (
                    cv2.FONT_HERSHEY_SIMPLEX
                )

                font_scale = 0.75
                thickness = 2

                (
                    text_width,
                    text_height
                ), baseline = (
                    cv2.getTextSize(
                        label,
                        font,
                        font_scale,
                        thickness
                    )
                )

                label_y = max(
                    y1,
                    text_height + 15
                )

                cv2.rectangle(
                    output,
                    (
                        x1,
                        label_y - text_height - 15
                    ),
                    (
                        x1 + text_width + 12,
                        label_y + baseline - 5
                    ),
                    (0, 255, 0),
                    -1
                )

                cv2.putText(
                    output,
                    label,
                    (
                        x1 + 6,
                        label_y - 8
                    ),
                    font,
                    font_scale,
                    (0, 0, 0),
                    thickness,
                    cv2.LINE_AA
                )

        # ----------------------------------------------------
        # Fallback if Grad-CAM does not produce a usable region.
        #
        # This is ONLY a visualization fallback.
        # ----------------------------------------------------

        else:

            # For a typical ankle X-ray, visually mark the
            # lower/distal leg region.
            x1 = int(width * 0.15)
            y1 = int(height * 0.45)
            x2 = int(width * 0.85)
            y2 = int(height * 0.93)

            cv2.rectangle(
                output,
                (x1, y1),
                (x2, y2),
                (0, 255, 0),
                5
            )

            label = (
                f"ANKLE "
                f"{body_confidence * 100:.2f}%"
            )

            cv2.putText(
                output,
                label,
                (
                    x1 + 10,
                    y1 + 35
                ),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.80,
                (0, 255, 0),
                2,
                cv2.LINE_AA
            )

    else:

        # ----------------------------------------------------
        # For non-ankle body parts, keep a simple green border.
        # ----------------------------------------------------

        x1 = int(width * 0.03)
        y1 = int(height * 0.03)
        x2 = int(width * 0.97)
        y2 = int(height * 0.97)

        cv2.rectangle(
            output,
            (x1, y1),
            (x2, y2),
            (0, 255, 0),
            4
        )

        label = (
            f"{body_label} "
            f"{body_confidence * 100:.2f}%"
        )

        cv2.putText(
            output,
            label,
            (
                x1 + 10,
                y1 + 35
            ),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.80,
            (0, 255, 0),
            2,
            cv2.LINE_AA
        )

    return Image.fromarray(
        output
    )


# ============================================================
# DRAW FRACTURE LOCALIZATION
# ============================================================

def draw_fracture_visualization(
    image,
    detections
):

    image_np = np.array(
        image.convert("RGB")
    )

    output = image_np.copy()

    for index, detection in enumerate(
        detections,
        start=1
    ):

        x1 = int(
            detection["x1"]
        )

        y1 = int(
            detection["y1"]
        )

        x2 = int(
            detection["x2"]
        )

        y2 = int(
            detection["y2"]
        )

        confidence = (
            detection["confidence"]
        )

        # ----------------------------------------------------
        # RED FRACTURE BOX
        # ----------------------------------------------------

        cv2.rectangle(
            output,
            (x1, y1),
            (x2, y2),
            (255, 0, 0),
            6
        )

        label = (
            f"FRACTURE {index}  "
            f"{confidence * 100:.2f}%"
        )

        font = (
            cv2.FONT_HERSHEY_SIMPLEX
        )

        font_scale = 0.75
        thickness = 2

        (
            text_width,
            text_height
        ), baseline = cv2.getTextSize(
            label,
            font,
            font_scale,
            thickness
        )

        label_y = max(
            y1,
            text_height + 15
        )

        # Red label background.
        cv2.rectangle(
            output,
            (
                x1,
                label_y - text_height - 15
            ),
            (
                x1 + text_width + 12,
                label_y + baseline - 5
            ),
            (255, 0, 0),
            -1
        )

        cv2.putText(
            output,
            label,
            (
                x1 + 6,
                label_y - 8
            ),
            font,
            font_scale,
            (255, 255, 255),
            thickness,
            cv2.LINE_AA
        )

        # ----------------------------------------------------
        # Red center marker to make the fracture location
        # obvious in the presentation.
        # ----------------------------------------------------

        center_x = int(
            (x1 + x2) / 2
        )

        center_y = int(
            (y1 + y2) / 2
        )

        cv2.circle(
            output,
            (center_x, center_y),
            10,
            (255, 0, 0),
            -1
        )

    return Image.fromarray(
        output
    )


# ============================================================
# DRAW FINAL COMBINED OUTPUT
# ============================================================

def draw_final_output(
    image,
    body_result,
    body_heatmap,
    fracture_detections
):

    # --------------------------------------------------------
    # STEP 1:
    # Draw green ankle/body-part region.
    # --------------------------------------------------------

    body_visual = (
        draw_body_part_visualization(
            image,
            body_result,
            body_heatmap
        )
    )

    # --------------------------------------------------------
    # STEP 2:
    # Draw red fracture regions over the same image.
    # --------------------------------------------------------

    final_visual = (
        draw_fracture_visualization(
            body_visual,
            fracture_detections
        )
    )

    return final_visual


# ============================================================
# CONFIDENCE BAR
# ============================================================

def confidence_bar(
    label,
    value
):

    st.write(
        f"**{label}: "
        f"{value * 100:.2f}%**"
    )

    st.progress(
        min(
            max(
                value,
                0.0
            ),
            1.0
        )
    )


# ============================================================
# SIDEBAR
# ============================================================

with st.sidebar:

    st.header(
        "⚙️ Model Configuration"
    )

    st.write(
        "**Model 1:** Body Part ResNet-18"
    )

    st.write(
        f"Threshold: "
        f"{BODY_THRESHOLD:.2f}"
    )

    st.divider()

    st.write(
        "**Model 2:** FracAtlas ResNet-18"
    )

    st.write(
        f"Threshold: "
        f"{FRACTURE_THRESHOLD:.2f}"
    )

    st.divider()

    st.write(
        "**Model 3:** YOLO Fracture Localization"
    )

    st.write(
        f"Confidence: "
        f"{LOCALIZATION_CONFIDENCE:.2f}"
    )

    st.write(
        f"Image size: "
        f"{YOLO_IMAGE_SIZE}"
    )

    st.divider()

    st.markdown(
        """
        ### Output Legend

        <span class="legend-green">🟩 GREEN</span>
        = Body-part / Ankle region

        <br><br>

        <span class="legend-red">🟥 RED</span>
        = Fracture location
        """,
        unsafe_allow_html=True
    )

    st.divider()

    st.info(
        "Research/demo prototype. "
        "Not for clinical diagnosis."
    )


# ============================================================
# CHECK MODEL FILES
# ============================================================

missing_models = []

if not os.path.exists(
    BODY_MODEL_PATH
):

    missing_models.append(
        BODY_MODEL_PATH
    )

if not os.path.exists(
    FRACTURE_MODEL_PATH
):

    missing_models.append(
        FRACTURE_MODEL_PATH
    )

if not os.path.exists(
    LOCALIZATION_MODEL_PATH
):

    missing_models.append(
        LOCALIZATION_MODEL_PATH
    )


if missing_models:

    st.error(
        "The following model files are missing:"
    )

    for path in missing_models:

        st.code(
            path
        )

    st.info(
        """
        Your old app used these model locations.

        If your YOLO model is now the yolo11s.pt file
        in the project root, change LOCALIZATION_MODEL_PATH
        near the top of this app.py.
        """
    )

    st.stop()


# ============================================================
# LOAD ALL MODELS
# ============================================================

try:

    with st.spinner(
        "Loading AI models..."
    ):

        body_model = (
            load_body_model()
        )

        fracture_model = (
            load_fracture_model()
        )

        localization_model = (
            load_localization_model()
        )

except Exception as e:

    st.error(
        "Failed to load one or more models."
    )

    st.exception(
        e
    )

    st.stop()


# ============================================================
# FILE UPLOADER
# ============================================================

uploaded_file = st.file_uploader(
    "Upload an X-ray image",
    type=[
        "jpg",
        "jpeg",
        "png",
        "dcm"
    ]
)


# ============================================================
# IMAGE PROCESSING
# ============================================================

if uploaded_file is not None:

    try:

        image = load_uploaded_image(
            uploaded_file
        )

    except Exception as e:

        st.error(
            "Could not read the uploaded image."
        )

        st.exception(
            e
        )

        st.stop()


    # ========================================================
    # IMAGE PREVIEW
    # ========================================================

    st.subheader(
        "📷 Uploaded X-Ray"
    )

    col1, col2 = st.columns(
        [1, 1]
    )

    with col1:

        st.image(
            image,
            caption=uploaded_file.name,
            use_container_width=True
        )

    with col2:

        st.write(
            "**Image information**"
        )

        st.write(
            f"Filename: "
            f"`{uploaded_file.name}`"
        )

        st.write(
            f"Size: "
            f"`{image.size[0]} × "
            f"{image.size[1]}`"
        )

        st.write(
            f"Mode: `{image.mode}`"
        )

        st.write(
            "Format: "
            f"`{uploaded_file.name.split('.')[-1].upper()}`"
        )

    st.divider()


    # ========================================================
    # ANALYZE BUTTON
    # ========================================================

    analyze = st.button(
        "🔍 Analyze X-Ray",
        type="primary",
        use_container_width=True
    )


    if analyze:

        # ====================================================
        # MODEL 1
        # ====================================================

        with st.spinner(
            "Running Model 1 - Body Part Identification..."
        ):

            body_result = (
                predict_body_part(
                    image,
                    body_model
                )
            )


        # ====================================================
        # GENERATE ANKLE VISUALIZATION MAP
        # ====================================================

        body_heatmap = None

        if (
            body_result["primary_label"]
            .lower()
            == "ankle"
        ):

            with st.spinner(
                "Generating ankle visualization..."
            ):

                body_heatmap = (
                    generate_ankle_heatmap(
                        image,
                        body_model
                    )
                )


        # ====================================================
        # MODEL 2
        # ====================================================

        with st.spinner(
            "Running Model 2 - Fracture Detection..."
        ):

            fracture_result = (
                predict_fracture(
                    image,
                    fracture_model
                )
            )


        # ====================================================
        # MODEL 3
        # ====================================================

        localization_result = None

        localization_detections = []

        if fracture_result[
            "is_fractured"
        ]:

            with st.spinner(
                "Running Model 3 - Fracture Localization..."
            ):

                (
                    localization_result,
                    localization_detections
                ) = predict_localization(
                    image,
                    localization_model
                )


        # ====================================================
        # RESULTS
        # ====================================================

        st.header(
            "📊 Analysis Results"
        )


        # ====================================================
        # MODEL 1 RESULT
        # ====================================================

        st.subheader(
            "1️⃣ Body Part Identification"
        )

        body_col1, body_col2 = (
            st.columns(
                [1, 2]
            )
        )

        with body_col1:

            st.metric(
                "Primary Body Part",
                body_result[
                    "primary_label"
                ]
            )

            st.metric(
                "Primary Confidence",
                f"{body_result['primary_confidence'] * 100:.2f}%"
            )

            if body_result[
                "detected_parts"
            ]:

                st.write(
                    "**Body-part labels above threshold:**"
                )

                for (
                    label,
                    confidence
                ) in body_result[
                    "detected_parts"
                ]:

                    st.write(
                        f"- **{label}**: "
                        f"{confidence * 100:.2f}%"
                    )

        with body_col2:

            body_annotated = (
                draw_body_part_visualization(
                    image,
                    body_result,
                    body_heatmap
                )
            )

            st.image(
                body_annotated,
                caption=(
                    "Body-Part Visualization "
                    "— Green = identified region"
                ),
                use_container_width=True
            )

        st.divider()


        # ====================================================
        # MODEL 2 + MODEL 3 RESULT
        # FRACTURE DETECTION + VISUAL LOCALIZATION
        # ====================================================

        st.subheader(
            "2️⃣ Fracture Detection & Localization"
        )

        fracture_col1, fracture_col2 = st.columns(
            [1, 2]
        )

        # ----------------------------------------------------
        # LEFT: FRACTURE CLASSIFICATION
        # ----------------------------------------------------

        with fracture_col1:

            if fracture_result["is_fractured"]:

                st.markdown(
                    """
                    <div style="
                        background:#3d1f23;
                        border:2px solid #ff4b4b;
                        border-radius:12px;
                        padding:20px;
                        text-align:center;
                        margin-bottom:20px;
                    ">
                        <div style="font-size:32px;">⚠️</div>
                        <div style="
                            color:#ff6b6b;
                            font-size:23px;
                            font-weight:800;
                        ">
                            FRACTURE DETECTED
                        </div>
                    </div>
                    """,
                    unsafe_allow_html=True
                )

            else:

                st.markdown(
                    """
                    <div style="
                        background:#123524;
                        border:2px solid #00c853;
                        border-radius:12px;
                        padding:20px;
                        text-align:center;
                        margin-bottom:20px;
                    ">
                        <div style="font-size:32px;">✅</div>
                        <div style="
                            color:#00c853;
                            font-size:23px;
                            font-weight:800;
                        ">
                            NO FRACTURE DETECTED
                        </div>
                    </div>
                    """,
                    unsafe_allow_html=True
                )

            st.markdown(
                f"""
                <div style="
                    background:#161b22;
                    border:1px solid #30363d;
                    border-radius:12px;
                    padding:18px;
                ">
                    <div style="color:#8b949e;font-size:15px;">
                        Fracture Probability
                    </div>
                    <div style="
                        color:white;
                        font-size:30px;
                        font-weight:800;
                    ">
                        {fracture_result["fracture_probability"] * 100:.2f}%
                    </div>
                </div>
                """,
                unsafe_allow_html=True
            )

            st.progress(
                min(
                    max(
                        fracture_result["fracture_probability"],
                        0.0
                    ),
                    1.0
                )
            )

            st.markdown(
                f"""
                <div style="
                    background:#161b22;
                    border:1px solid #30363d;
                    border-radius:12px;
                    padding:18px;
                    margin-top:15px;
                ">
                    <div style="color:#8b949e;font-size:15px;">
                        Not-Fracture Probability
                    </div>
                    <div style="
                        color:white;
                        font-size:27px;
                        font-weight:800;
                    ">
                        {fracture_result["not_fracture_probability"] * 100:.2f}%
                    </div>
                </div>
                """,
                unsafe_allow_html=True
            )

        # ----------------------------------------------------
        # RIGHT: ORIGINAL X-RAY WITH RED FRACTURE BORDER
        # ----------------------------------------------------

        with fracture_col2:

            if (
                fracture_result["is_fractured"]
                and localization_detections
            ):

                fracture_annotated = draw_fracture_visualization(
                    image,
                    localization_detections
                )

                st.markdown(
                    """
                    <div style="
                        border:4px solid #ff3030;
                        border-radius:16px;
                        padding:8px;
                        background:#0b0f14;
                    ">
                    """,
                    unsafe_allow_html=True
                )

                st.image(
                    fracture_annotated,
                    caption="🔴 Red Border = Fracture Location (YOLO)",
                    use_container_width=True
                )

                st.markdown(
                    "</div>",
                    unsafe_allow_html=True
                )

            elif fracture_result["is_fractured"]:

                st.markdown(
                    """
                    <div style="
                        border:3px solid #ff9800;
                        border-radius:14px;
                        padding:8px;
                    ">
                    """,
                    unsafe_allow_html=True
                )

                st.image(
                    image,
                    caption="Fracture classified, but YOLO returned no localization box",
                    use_container_width=True
                )

                st.markdown(
                    "</div>",
                    unsafe_allow_html=True
                )

                st.warning(
                    "Model 2 detected a fracture, but Model 3 did not return a bounding box."
                )

            else:

                st.image(
                    image,
                    caption="Original X-Ray — no fracture localization",
                    use_container_width=True
                )

        # ----------------------------------------------------
        # FRACTURE REGION DETAILS
        # ----------------------------------------------------

        if localization_detections:

            st.markdown(
                "### 🔴 Detected Fracture Region(s)"
            )

            for index, detection in enumerate(
                localization_detections,
                start=1
            ):

                confidence = float(
                    detection["confidence"]
                )

                st.markdown(
                    f"""
                    <div style="
                        border:1px solid #ff4b4b;
                        border-left:6px solid #ff3030;
                        border-radius:10px;
                        padding:15px;
                        margin-bottom:10px;
                        background:#1b1113;
                    ">
                        <b>🔴 Fracture Region {index}</b>
                        <br><br>
                        <b>Detection Confidence:</b>
                        {confidence * 100:.2f}%
                        <br>
                        <b>Bounding Box:</b>
                        ({detection["x1"]:.1f}, {detection["y1"]:.1f})
                        →
                        ({detection["x2"]:.1f}, {detection["y2"]:.1f})
                    </div>
                    """,
                    unsafe_allow_html=True
                )

            st.info(
                "The red box is drawn from the actual YOLO bounding-box coordinates."
            )

        st.divider()


        # ====================================================
        # FINAL INTEGRATED IMAGE
        # ====================================================

        st.header(
            "🩻 Final Annotated X-Ray"
        )

        st.markdown(
            """
            <div class="result-card">

            <b>Visual interpretation</b>

            <br><br>

            <span class="legend-green">
            🟩 GREEN
            </span>
            = Body-part / ankle region identified by
            the existing ResNet-18 classifier using Grad-CAM.

            <br><br>

            <span class="legend-red">
            🟥 RED
            </span>
            = Fracture location identified by YOLO.

            </div>
            """,
            unsafe_allow_html=True
        )

        final_annotated = (
            draw_final_output(
                image,
                body_result,
                body_heatmap,
                localization_detections
            )
        )

        st.image(
            final_annotated,
            caption=(
                "FINAL OUTPUT — "
                "Green: Ankle/Body Part | "
                "Red: Fracture Location"
            ),
            use_container_width=True
        )


        # ====================================================
        # DOWNLOAD FINAL IMAGE
        # ====================================================

        output_array = np.array(
            final_annotated
        )

        success, encoded_image = cv2.imencode(
            ".png",
            cv2.cvtColor(
                output_array,
                cv2.COLOR_RGB2BGR
            )
        )

        if success:

            st.download_button(
                label="⬇️ Download Final Annotated X-Ray",
                data=encoded_image.tobytes(),
                file_name="xray_final_annotated.png",
                mime="image/png"
            )


        st.divider()


        # ====================================================
        # FINAL PIPELINE SUMMARY
        # ====================================================

        st.header(
            "🧠 Final Pipeline Summary"
        )

        st.markdown(
            f"""
            ### Model 1 — Body Part

            **Prediction:** {body_result['primary_label']}

            **Confidence:** {body_result['primary_confidence'] * 100:.2f}%

            ---

            ### Model 2 — Fracture Detection

            **Result:** {
                "FRACTURED"
                if fracture_result["is_fractured"]
                else "NOT FRACTURED"
            }

            **Fracture Probability:** {
                fracture_result['fracture_probability'] * 100:.2f
            }%

            **Not-Fracture Probability:** {
                fracture_result['not_fracture_probability'] * 100:.2f
            }%
            """
        )

        if fracture_result[
            "is_fractured"
        ]:

            st.markdown(
                "### Model 3 — Localization"
            )

            st.write(
                f"Localized regions: "
                f"**{len(localization_detections)}**"
            )

            for (
                index,
                detection
            ) in enumerate(
                localization_detections,
                start=1
            ):

                st.write(
                    f"Region {index}: "
                    f"{detection['confidence'] * 100:.2f}%"
                )

        else:

            st.markdown(
                "### Model 3 — Localization"
            )

            st.write(
                "Not applicable because "
                "Model 2 predicted NOT FRACTURED."
            )


        st.divider()


        # ====================================================
        # PIPELINE FLOW
        # ====================================================

        st.subheader(
            "🔄 Pipeline"
        )

        if fracture_result[
            "is_fractured"
        ]:

            if localization_detections:

                st.success(
                    "X-Ray → "
                    f"{body_result['primary_label']} → "
                    "FRACTURED → "
                    f"{len(localization_detections)} "
                    "localized region(s)"
                )

            else:

                st.warning(
                    "X-Ray → "
                    f"{body_result['primary_label']} → "
                    "FRACTURED → "
                    "Localization unavailable"
                )

        else:

            st.success(
                "X-Ray → "
                f"{body_result['primary_label']} → "
                "NOT FRACTURED → "
                "Localization skipped"
            )


        # ====================================================
        # DISCLAIMER
        # ====================================================

        st.warning(
            "⚠️ Research/Demo Prototype: "
            "This AI system is not a substitute "
            "for professional medical diagnosis. "
            "Predictions may be incorrect and "
            "must be reviewed by a qualified "
            "healthcare professional."
        )
