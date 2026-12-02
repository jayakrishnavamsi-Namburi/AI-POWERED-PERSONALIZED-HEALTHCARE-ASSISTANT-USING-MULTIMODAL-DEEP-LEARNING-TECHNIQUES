# Computational Hardware Audit: ResNet-18 Body Part Classifier

**Model Architecture:** ResNet-18 (`torchvision.models.resnet18`, 11.2M parameters)  
**Task:** 22-class Multi-label X-ray Body Part Identification  
**Training Script:** `xray_all_model/train_body_part.py`  
**Checkpoint:** `xray_all_model/models/body_part_resnet18.pth`  

---

## 1. Verified Historical Training Environment

Forensic analysis of the training script `train_body_part.py`, dataset loader `dataset.py`, and checkpoint file `body_part_resnet18.pth` reveals:

1. **Device Selection Code:**
   In `train_body_part.py` (lines 38–40):
   ```python
   DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
   ```
   The virtual environment is configured with `torch-2.13.0+cpu` (official CPU-only binary wheel). Therefore, `torch.cuda.is_available()` evaluates to `False`, and training strictly executed on the **CPU**.
2. **CPU Specifications:**
   - **Processor:** 13th Gen Intel(R) Core(TM) i5-1335U (Intel64 Family 6 Model 186 Stepping 3)
   - **Architecture:** 10 physical cores (2 Performance-cores up to 4.60 GHz, 8 Efficient-cores up to 3.40 GHz), 12 logical processors
3. **Memory (RAM):**
   - **System Physical Memory:** 15.72 GB (~16 GB DDR4/DDR5)
   - **DataLoader Worker Configuration:** `num_workers = 0` (synchronous single-process loading, avoiding Windows CPU worker spawn overhead).
4. **GPU Utilization:**
   - **Dedicated GPU:** None. No CUDA-capable device was utilized during training.
   - **CUDA / cuDNN Version:** Not applicable (`torch.version.cuda` is `None`).
5. **Software Stack:**
   - **Operating System:** Microsoft Windows 11 64-bit (Build 10.0.26300)
   - **Python Version:** 3.10.11 (64-bit)
   - **PyTorch Version:** 2.13.0+cpu
   - **Torchvision Version:** 0.18.0+cpu
   - **Pydicom Version:** 2.4.4
6. **Training Duration:**
   - Total Epochs: 10 (Stage 1: 5 epochs, Stage 2: 5 epochs)
   - Batch Size: 8
   - Total Training Duration: Approximately **12 minutes** on host CPU.
