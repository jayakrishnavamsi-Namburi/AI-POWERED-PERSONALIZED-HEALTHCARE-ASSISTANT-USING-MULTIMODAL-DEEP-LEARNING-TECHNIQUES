import os
import sys
import json
import torch_loader
import torch
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import cv2
import torchvision.transforms as T

from dataset import resize_and_pad, TARGET_HEIGHT, TARGET_WIDTH
from model import PrescriptionOCRNet

WORKSPACE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(WORKSPACE_DIR, "data")
MODEL_PATH = os.path.join(WORKSPACE_DIR, "prescription_ocr_model.pth")
CLASS_MAPPING_PATH = os.path.join(WORKSPACE_DIR, "class_mapping.json")
MEDICINE_DB_PATH = os.path.join(WORKSPACE_DIR, "medicine_db.json")
HISTORY_SAVE_PATH = os.path.join(WORKSPACE_DIR, "training_history.json")
EVAL_RESULTS_PATH = os.path.join(WORKSPACE_DIR, "evaluation_metrics.json")

class PrescriptionOCREngine:
    def __init__(self, model_path=MODEL_PATH, class_mapping_path=CLASS_MAPPING_PATH, db_path=MEDICINE_DB_PATH):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model_path = model_path
        self.class_mapping_path = class_mapping_path
        self.db_path = db_path
        
        self.model = None
        self.class_to_idx = {}
        self.idx_to_class = {}
        self.generic_to_idx = {}
        self.idx_to_generic = {}
        self.med_to_generic = {}
        self.medicine_db = {}
        
        self._load_resources()
        
    def _load_resources(self):
        # Load Knowledge Base
        if os.path.exists(self.db_path):
            with open(self.db_path, "r", encoding="utf-8") as f:
                self.medicine_db = json.load(f)
                
        # Load Class Mapping
        if os.path.exists(self.class_mapping_path):
            with open(self.class_mapping_path, "r", encoding="utf-8") as f:
                mapping = json.load(f)
                self.class_to_idx = mapping["class_to_idx"]
                self.idx_to_class = {int(k): v for k, v in mapping["idx_to_class"].items()}
                self.generic_to_idx = mapping.get("generic_to_idx", {})
                self.idx_to_generic = {int(k): v for k, v in mapping.get("idx_to_generic", {}).items()}
                self.med_to_generic = mapping.get("med_to_generic", {})
                
        # Load Model
        if os.path.exists(self.model_path) and len(self.class_to_idx) > 0:
            self.model = PrescriptionOCRNet(
                num_classes=len(self.class_to_idx),
                num_generic_classes=len(self.generic_to_idx),
                pretrained=False
            ).to(self.device)
            checkpoint = torch.load(self.model_path, map_location=self.device)
            self.model.load_state_dict(checkpoint['model_state_dict'])
            self.model.eval()
            print("PrescriptionOCREngine: Model loaded successfully.")
        else:
            print("PrescriptionOCREngine: Warning - model or mappings not yet loaded.")
            
        # Inference transform
        self.transform = T.Compose([
            T.ToTensor(),
            T.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])

    def predict_crop(self, pil_image: Image.Image, top_k=5):
        """
        Takes a single PIL image crop containing a handwritten medicine name
        and returns Top-K predictions with confidence and clinical metadata.
        """
        if self.model is None:
            self._load_resources()
            if self.model is None:
                raise RuntimeError("OCR Model is not loaded. Please ensure training is complete.")
                
        padded_img = resize_and_pad(pil_image, TARGET_HEIGHT, TARGET_WIDTH)
        tensor = self.transform(padded_img).unsqueeze(0).to(self.device)
        
        with torch.no_grad():
            logits = self.model(tensor)
            probs = torch.softmax(logits, dim=-1)[0]
            topk_probs, topk_indices = torch.topk(probs, k=min(top_k, len(self.class_to_idx)))
            
        results = []
        for prob, idx in zip(topk_probs.cpu().numpy(), topk_indices.cpu().numpy()):
            med_name = self.idx_to_class.get(int(idx), "Unknown")
            generic_name = self.med_to_generic.get(med_name, "Unknown")
            info = self.medicine_db.get(med_name, {})
            
            results.append({
                "medicine_name": med_name,
                "confidence": round(float(prob) * 100.0, 2),
                "generic_name": generic_name,
                "drug_class": info.get("drug_class", "Prescription Medication"),
                "description": info.get("description", "N/A"),
                "common_dosage": info.get("common_dosage", "As directed by physician"),
                "timing": info.get("timing", "As directed by physician")
            })
            
        return {
            "top_prediction": results[0],
            "all_predictions": results,
            "is_confident": results[0]["confidence"] >= 50.0
        }

    def segment_prescription_regions(self, cv_image: np.ndarray, min_area=600, max_area=400000):
        """
        Segments candidate handwritten word/line regions from a prescription document
        using adaptive thresholding and morphological connected components.
        """
        if len(cv_image.shape) == 3:
            gray = cv2.cvtColor(cv_image, cv2.COLOR_BGR2GRAY)
        else:
            gray = cv_image.copy()
            
        h, w = gray.shape
        
        # Contrast adjustment & Bilateral filter
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        
        # Adaptive thresholding to isolate ink strokes
        thresh = cv2.adaptiveThreshold(
            blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY_INV, 25, 12
        )
        
        # Morphological dilation to merge nearby handwritten letters into words
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (18, 5))
        dilated = cv2.dilate(thresh, kernel, iterations=2)
        
        # Find contours of candidate words
        contours, _ = cv2.findContours(dilated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        boxes = []
        for cnt in contours:
            x, y, bw, bh = cv2.boundingRect(cnt)
            area = bw * bh
            aspect_ratio = bw / float(bh)
            
            # Filter contours that fit typical handwritten words
            if min_area < area < max_area and bw > 30 and bh > 15:
                # Discard full-page borders or tiny speckles
                if bw < w * 0.95 and bh < h * 0.8:
                    boxes.append((x, y, bw, bh))
                    
        # Sort bounding boxes top-to-bottom
        boxes = sorted(boxes, key=lambda b: (b[1] // 40, b[0]))
        return boxes

    def process_prescription(self, image_input, min_confidence=25.0):
        """
        Processes a full prescription image or single word:
        - Detects handwritten word regions
        - Runs neural recognition
        - Annotates image with bounding boxes & predicted labels
        - Returns structured result list
        """
        if isinstance(image_input, str):
            pil_img = Image.open(image_input).convert("RGB")
        elif isinstance(image_input, Image.Image):
            pil_img = image_input.convert("RGB")
        elif isinstance(image_input, np.ndarray):
            if len(image_input.shape) == 2:
                pil_img = Image.fromarray(image_input).convert("RGB")
            else:
                pil_img = Image.fromarray(cv2.cvtColor(image_input, cv2.COLOR_BGR2RGB))
        else:
            raise ValueError("Unsupported image input type.")
            
        img_np = np.array(pil_img)
        h, w, _ = img_np.shape
        
        # Check if the image is already a single cropped word or a full page
        is_single_word = (w <= 600 and h <= 300) or (w / max(1, h) > 1.8 and h < 250)
        
        if is_single_word:
            pred = self.predict_crop(pil_img, top_k=5)
            # Create annotated single word
            annotated = pil_img.copy()
            draw = ImageDraw.Draw(annotated)
            top = pred["top_prediction"]
            tag = f"{top['medicine_name']} ({top['confidence']}%)"
            draw.rectangle([(2, 2), (w - 2, h - 2)], outline="#10b981", width=3)
            
            return {
                "is_full_document": False,
                "annotated_image": annotated,
                "detected_medicines": [{
                    "box": [0, 0, w, h],
                    "top_prediction": top,
                    "all_candidates": pred["all_predictions"]
                }],
                "total_medicines": 1
            }
            
        # Full Document Mode: Segment candidate words
        boxes = self.segment_prescription_regions(img_np)
        
        # Annotate image
        annotated = pil_img.copy()
        draw = ImageDraw.Draw(annotated)
        
        detected_list = []
        
        for idx, (bx, by, bw, bh) in enumerate(boxes):
            # Add padding
            pad_x = int(bw * 0.05)
            pad_y = int(bh * 0.08)
            x1 = max(0, bx - pad_x)
            y1 = max(0, by - pad_y)
            x2 = min(w, bx + bw + pad_x)
            y2 = min(h, by + bh + pad_y)
            
            crop = pil_img.crop((x1, y1, x2, y2))
            pred = self.predict_crop(crop, top_k=3)
            top = pred["top_prediction"]
            
            if top["confidence"] >= min_confidence:
                # Color code based on confidence
                color = "#10b981" if top["confidence"] >= 60 else "#f59e0b"
                draw.rectangle([(x1, y1), (x2, y2)], outline=color, width=3)
                
                # Label badge
                label_text = f"#{len(detected_list)+1} {top['medicine_name']} ({top['confidence']}%)"
                draw.rectangle([(x1, max(0, y1 - 20)), (x1 + len(label_text) * 8 + 8, y1)], fill=color)
                draw.text((x1 + 4, max(0, y1 - 18)), label_text, fill="#ffffff")
                
                detected_list.append({
                    "id": len(detected_list) + 1,
                    "box": [x1, y1, x2, y2],
                    "crop_image": crop,
                    "top_prediction": top,
                    "all_candidates": pred["all_predictions"]
                })
                
        # If no bounding boxes passed threshold (e.g. clean crop uploaded as full image), classify whole image
        if len(detected_list) == 0:
            pred = self.predict_crop(pil_img, top_k=5)
            top = pred["top_prediction"]
            draw.rectangle([(4, 4), (w - 4, h - 4)], outline="#3b82f6", width=3)
            detected_list.append({
                "id": 1,
                "box": [0, 0, w, h],
                "crop_image": pil_img,
                "top_prediction": top,
                "all_candidates": pred["all_predictions"]
            })
            
        return {
            "is_full_document": True,
            "annotated_image": annotated,
            "detected_medicines": detected_list,
            "total_medicines": len(detected_list)
        }
