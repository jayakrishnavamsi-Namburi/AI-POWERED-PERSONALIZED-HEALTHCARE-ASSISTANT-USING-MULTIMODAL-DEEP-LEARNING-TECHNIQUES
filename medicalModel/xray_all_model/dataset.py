import numpy as np
import pandas as pd
import pydicom
import torch

from PIL import Image
from torch.utils.data import Dataset
from torchvision import transforms


# ============================================================
# BODY PARTS
# ============================================================

BODY_PARTS = {
    0: "Abdomen",
    1: "Ankle",
    2: "Cervical Spine",
    3: "Chest",
    4: "Clavicles",
    5: "Elbow",
    6: "Feet",
    7: "Finger",
    8: "Forearm",
    9: "Hand",
    10: "Hip",
    11: "Knee",
    12: "Lower Leg",
    13: "Lumbar Spine",
    14: "Others",
    15: "Pelvis",
    16: "Shoulder",
    17: "Sinus",
    18: "Skull",
    19: "Thigh",
    20: "Thoracic Spine",
    21: "Wrist"
}


NUM_CLASSES = 22


# ============================================================
# IMAGE TRANSFORM
# ============================================================

transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
])


# ============================================================
# DICOM LOADER
# ============================================================

def load_dicom(path):

    ds = pydicom.dcmread(path)

    pixels = ds.pixel_array.astype(np.float32)

    # MONOCHROME1 images need inversion
    if getattr(ds, "PhotometricInterpretation", "") == "MONOCHROME1":
        pixels = pixels.max() - pixels

    # Normalize
    min_value = pixels.min()
    max_value = pixels.max()

    if max_value > min_value:
        pixels = (pixels - min_value) / (max_value - min_value)
    else:
        pixels = np.zeros_like(pixels)

    # Convert to 8-bit
    pixels = (pixels * 255).clip(0, 255).astype(np.uint8)

    # PIL image
    image = Image.fromarray(pixels).convert("L")

    return image


# ============================================================
# MULTI-LABEL CONVERSION
# ============================================================

def encode_labels(target):

    vector = np.zeros(NUM_CLASSES, dtype=np.float32)

    labels = str(target).strip().split()

    for label in labels:

        class_id = int(label)

        if 0 <= class_id < NUM_CLASSES:
            vector[class_id] = 1.0

    return torch.tensor(vector, dtype=torch.float32)


# ============================================================
# PYTORCH DATASET
# ============================================================

class XRayDataset(Dataset):

    def __init__(self, metadata_csv, transform=None):

        self.df = pd.read_csv(metadata_csv)

        self.transform = transform

    def __len__(self):

        return len(self.df)

    def __getitem__(self, index):

        row = self.df.iloc[index]

        image_path = row["image_path"]

        target = row["Target"]

        # Load DICOM
        image = load_dicom(image_path)

        # Transform
        if self.transform:
            image = self.transform(image)

        # Convert grayscale → 3 channels
        image = image.repeat(3, 1, 1)

        # Multi-label target
        labels = encode_labels(target)

        return image, labels