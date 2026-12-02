import torch
cp = torch.load(r"g:\capstoreproject\medicalModel\xray_all_model\models\fracture_resnet50_leakage_fixed_best.pth", map_location="cpu")
print("Epoch:", cp.get("epoch"))
print("Metrics:", cp.get("metrics"))
print("Threshold:", cp.get("threshold"))
