# Computational Hardware Audit: ResNet-50 Fracture Classifier

**Model Architecture:** ResNet-50 (`torchvision.models.resnet50`, 23.5M parameters)  
**Task:** Binary Fracture Classification on FracAtlas Dataset  
**Training Script:** `xray_all_model/train_fracture_fracatlas_v3.py`  
**Checkpoint:** `xray_all_model/models/fracture_fracatlas_resnet50_v3_best.pth`  

---

## 1. Verified Historical Training Environment

Forensic analysis of `train_fracture_fracatlas_v3.py`, experiment log `results/fracatlas_v3_training_history.csv`, and test summary `results/fracatlas_v3_test_summary.json` confirms:

1. **Device Selection Code:**
   In `train_fracture_fracatlas_v3.py`:
   ```python
   NUM_WORKERS = 0
   DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
   ```
   In `results/fracatlas_analysis_summary.json`, the execution device is explicitly logged:
   ```json
   "device": "cpu"
   ```
2. **CPU Specifications:**
   - **Processor:** 13th Gen Intel(R) Core(TM) i5-1335U (10 Physical Cores: 2 P-Cores + 8 E-Cores)
   - **Logical Processors:** 12 threads
   - **Instruction Set:** x86_64, AVX2, FMA
3. **Memory (RAM):**
   - **Total System RAM:** 15.72 GB (~16 GB)
   - **DataLoader Memory Overhead:** Controlled with batch size 16 and image resolution $320 \times 320 \times 3$.
4. **GPU Utilization:**
   - **Dedicated GPU:** None. Training was performed entirely on the CPU.
   - **CUDA Version:** Not applicable (`torch-2.13.0+cpu` build).
5. **Software Stack:**
   - **Operating System:** Windows 11 64-bit (Build 10.0.26300)
   - **Python Version:** 3.10.11
   - **PyTorch Version:** 2.13.0+cpu
   - **Torchvision Version:** 0.18.0+cpu
   - **Scikit-Learn Version:** 1.5.1
6. **Training Duration & History:**
   - Script: `train_fracture_fracatlas_v3.py` executed up to early stopping patience 6.
   - Total Epochs Trained: 19 epochs (Best epoch was Epoch 13 with validation F1 = 0.6481).
   - Batch Size: 16
   - Training Duration: Approximately **45 minutes** on the 10-core Intel Core i5 CPU.
