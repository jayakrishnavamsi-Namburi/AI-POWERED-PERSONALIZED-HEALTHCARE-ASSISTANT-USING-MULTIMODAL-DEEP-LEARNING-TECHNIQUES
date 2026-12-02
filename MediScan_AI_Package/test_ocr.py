import os
import sys
import torch_loader
import pandas as pd
from PIL import Image
from ocr_engine import PrescriptionOCREngine

def test_engine():
    print("Initializing PrescriptionOCREngine...")
    engine = PrescriptionOCREngine()
    
    # Load manifest and pick 5 distinct test samples
    manifest_path = os.path.join("data", "unified_dataset_manifest.csv")
    df = pd.read_csv(manifest_path)
    test_df = df[df['split'] == 'Testing']
    
    sample_meds = ["Napa", "Sergel", "Ace", "Azithrocin", "Filmet"]
    
    print("\n--- Testing Single Word Predictions ---")
    for med in sample_meds:
        sub = test_df[test_df['MEDICINE_NAME'] == med]
        if len(sub) > 0:
            sample = sub.iloc[0]
            img_path = sample['full_image_path']
            
            if os.path.exists(img_path):
                img = Image.open(img_path)
                res = engine.predict_crop(img, top_k=3)
                top = res["top_prediction"]
                
                print(f"Target: {med:<12} | Predicted: {top['medicine_name']:<12} | "
                      f"Conf: {top['confidence']:>5}% | Generic: {top['generic_name']} | "
                      f"Class: {top['drug_class']}")
                      
    print("\n--- Testing Full Prescription Mode ---")
    sample_img = Image.open(test_df.iloc[0]['full_image_path'])
    doc_res = engine.process_prescription(sample_img)
    print(f"Total detected medicines in slip: {doc_res['total_medicines']}")
    print("Top detected:", doc_res['detected_medicines'][0]['top_prediction'])
    print("\nEngine verification completed successfully!")

if __name__ == "__main__":
    test_engine()
