import pandas as pd
from pathlib import Path

OUT_DIR = Path(r"G:\capstoreproject\medicalModel\leakage_fixed_audit")
BASE_DIR = Path(r"G:\capstoreproject\medicalModel\xray_all_model")

hyperparams = [
    {
        "model": "ResNet-18",
        "task": "Body-Part Classification",
        "dataset": "UNIFESP X-ray",
        "input_resolution": "224x224",
        "batch_size": 32,
        "optimizer": "Adam",
        "learning_rate": "1e-4",
        "loss_function": "CrossEntropyLoss",
        "epochs": 20,
        "decision_threshold": 0.80,
        "notes": "Original verified checkpoint preserved; evaluates 22 anatomical classes"
    },
    {
        "model": "ResNet-50",
        "task": "Fracture Classification",
        "dataset": "FracAtlas (Unified Deduplicated Split)",
        "input_resolution": "224x224",
        "batch_size": 32,
        "optimizer": "AdamW (weight_decay=1e-4)",
        "learning_rate": "Stage 1: 1e-3, Stage 2: 1e-5",
        "loss_function": "BCEWithLogitsLoss (pos_weight=4.7054)",
        "epochs": "Stage 1: 5 epochs (head), Stage 2: 5 epochs (layer4+head)",
        "decision_threshold": "0.50 (default) / validated optimal",
        "notes": "Retrained on zero-leakage split (2,847 train, 609 val, 612 test); pos_weight handles 1:4.7 class imbalance"
    },
    {
        "model": "YOLO11s",
        "task": "Fracture Localization (Bounding Box)",
        "dataset": "FracAtlas YOLO Unified (Fractured subset)",
        "input_resolution": "640x640",
        "batch_size": 4,
        "optimizer": "Auto (Ultralytics AdamW/SGD)",
        "learning_rate": "lr0=0.01, lrf=0.01",
        "loss_function": "CIoU + DFL + BCE",
        "epochs": 10,
        "decision_threshold": "conf=0.25, iou=0.50",
        "notes": "Retrained exclusively on 499 fractured train images (648 boxes); evaluated on 108 test images (128 boxes)"
    },
    {
        "model": "Three-Stage Integrated Framework",
        "task": "Cascaded End-to-End Pipeline",
        "dataset": "Unified Held-Out Test Set (612 images)",
        "input_resolution": "Stage 1: 224x224, Stage 2: 224x224, Stage 3: 640x640",
        "batch_size": 1,
        "optimizer": "N/A (Inference)",
        "learning_rate": "N/A",
        "loss_function": "N/A",
        "epochs": "N/A",
        "decision_threshold": "S1: 0.80, S2: 0.50, S3: conf=0.25 / IoU=0.50",
        "notes": "Cascaded execution: S1 predicts body part, S2 predicts fracture probability; if fractured, triggers S3 localization"
    }
]

df_hp = pd.DataFrame(hyperparams)
df_hp.to_csv(OUT_DIR / "updated_hyperparameters.csv", index=False)
df_hp.to_csv(BASE_DIR / "results" / "updated_hyperparameters.csv", index=False)
print("Saved updated_hyperparameters.csv successfully.")
