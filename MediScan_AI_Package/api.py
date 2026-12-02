"""
FastAPI Backend REST API for Doctor Prescription OCR and Medicine Detection.
"""
import io
import json
import base64
from fastapi import FastAPI, File, UploadFile, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from PIL import Image
import uvicorn

from ocr_engine import PrescriptionOCREngine

app = FastAPI(
    title="Medical Doctor Prescription OCR API",
    description="Deep Learning OCR and Medicine Recognition Engine for Doctor Handwritten Prescriptions",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = PrescriptionOCREngine()

@app.get("/")
def index():
    return {
        "status": "online",
        "service": "Medical Doctor Prescription OCR API",
        "version": "1.0.0",
        "total_medicines_supported": len(engine.class_to_idx),
        "endpoints": [
            "/api/medicines",
            "/api/predict",
            "/api/scan"
        ]
    }

@app.get("/api/medicines")
def get_all_medicines():
    """Returns database of all supported medicines and clinical metadata."""
    return {
        "count": len(engine.medicine_db),
        "medicines": engine.medicine_db
    }

@app.post("/api/predict")
async def predict_single_medicine(
    file: UploadFile = File(...),
    top_k: int = Query(5, description="Number of candidate predictions to return")
):
    """
    Classifies a single cropped handwritten medicine name image.
    """
    try:
        image_bytes = await file.read()
        image = Image.open(io.BytesIO(image_bytes))
        results = engine.predict_crop(image, top_k=top_k)
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/scan")
async def scan_prescription_document(
    file: UploadFile = File(...),
    min_confidence: float = Query(25.0, description="Minimum confidence threshold percentage")
):
    """
    Segments and detects multiple handwritten medicine words from a prescription slip.
    """
    try:
        image_bytes = await file.read()
        image = Image.open(io.BytesIO(image_bytes))
        result = engine.process_prescription(image, min_confidence=min_confidence)
        
        # Convert annotated PIL image to base64
        buffered = io.BytesIO()
        result["annotated_image"].save(buffered, format="JPEG")
        img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")
        
        # Serialize detected medicines list
        cleaned_detections = []
        for det in result["detected_medicines"]:
            cleaned_detections.append({
                "id": det.get("id", 1),
                "box": det.get("box", []),
                "top_prediction": det.get("top_prediction", {}),
                "all_candidates": det.get("all_candidates", [])
            })
            
        return {
            "success": True,
            "is_full_document": result["is_full_document"],
            "total_medicines": result["total_medicines"],
            "annotated_image_base64": f"data:image/jpeg;base64,{img_str}",
            "detected_medicines": cleaned_detections
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run("api:app", host="127.0.0.1", port=8000, reload=False)
