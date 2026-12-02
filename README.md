# AI-Powered Personalized Healthcare Assistant Using Multimodal Deep Learning Techniques

A full-stack multimodal healthcare platform combining deep learning medical imaging pipelines (X-Ray fracture detection/localization and Brain MRI tumor classification), OCR + LLM medical report & prescription digitization, family patient profile management, and symptom-guided hospital recommendations.

---

## Architecture & Modules

- **`frontend/`**: React 19 + Vite SPA (`react-router-dom`, `axios`, `leaflet`, `react-markdown`, `lucide-react`).
- **`backend/`**: Node.js + Express 5 + MongoDB (Mongoose) REST API with JWT authentication, patient isolation (`FamilyMember` profiles), resilient Gemini API orchestration (`geminiConfig.js`), and Python ML subprocess bridges.
- **`medicalModel/xray_all_model/`**: PyTorch (`resnet18`) body-part & fracture classifiers + YOLOv11 (`yolo11n`) fracture localization pipeline (`ml/predict.py`).
- **`MRI/models/`**: TensorFlow/Keras EfficientNet Brain MRI classification pipeline (`predict_mri.py`).

---

## Key Features

1. **Multimodal Medical Imaging Analysis**
   - **X-Ray Pipeline**: Body-part classification -> fracture classification -> YOLO localization + Gemini clinical explanation.
   - **Brain MRI Pipeline**: EfficientNet tumor classification + Gemini visual/clinical reasoning.
2. **Medical Report & Prescription Digitization**
   - Two-stage Gemini OCR + structured JSON extraction for lab reports (PDF/images) and handwritten/printed prescriptions.
3. **Personalized AI Health Assistant**
   - Patient-memory-aware chat drawing from active family member demographics, conditions, allergies, prescriptions, reports, and imaging history.
4. **Family Health Profiles & Hospital Finder**
   - Switch between family member profiles with isolated records, plus symptom-based specialty routing and OpenStreetMap/Leaflet hospital discovery.

---

## Setup Instructions

### 1. Backend (`backend/`)
```bash
cd backend
npm install
cp .env.example .env
# Fill in MONGODB_URI, JWT_SECRET, GEMINI_API_KEY, and Python executable paths in .env
npm start
```

### 2. Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```

### 3. Python ML Environments (Optional for Local Inference)
- Create separate virtual environments for `medicalModel/xray_all_model` (PyTorch, Ultralytics, pydicom, Pillow) and `MRI` (TensorFlow, NumPy, Pillow) and point `PYTHON_PATH` / `MRI_PYTHON_PATH` in `backend/.env` to those executables.

---

> **Disclaimer**: This application is an AI-assisted healthcare research and educational platform. It does not provide clinical diagnoses or replace qualified medical professionals.
