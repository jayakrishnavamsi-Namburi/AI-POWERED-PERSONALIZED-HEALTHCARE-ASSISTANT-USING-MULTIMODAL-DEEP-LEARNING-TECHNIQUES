import os
import sys
import json
import torch_loader
import torch
from torch.utils.data import Dataset
from PIL import Image, ImageOps
import torchvision.transforms as T
import pandas as pd
import numpy as np

TARGET_HEIGHT = 128
TARGET_WIDTH = 256

def resize_and_pad(image: Image.Image, target_h=TARGET_HEIGHT, target_w=TARGET_WIDTH) -> Image.Image:
    """
    Resizes image maintaining aspect ratio and pads with white background (255)
    to avoid text distortion.
    """
    # Ensure RGB
    if image.mode in ('RGBA', 'LA'):
        background = Image.new('RGB', image.size, (255, 255, 255))
        if image.mode == 'RGBA':
            background.paste(image, mask=image.split()[3])
        else:
            background.paste(image, mask=image.split()[1])
        image = background
    elif image.mode != 'RGB':
        image = image.convert('RGB')
        
    orig_w, orig_h = image.size
    
    # Compute scale factor
    scale = min(target_w / orig_w, target_h / orig_h)
    new_w = max(1, int(orig_w * scale))
    new_h = max(1, int(orig_h * scale))
    
    resized = image.resize((new_w, new_h), Image.Resampling.BICUBIC)
    
    # Create canvas with white background
    padded = Image.new('RGB', (target_w, target_h), (255, 255, 255))
    paste_x = (target_w - new_w) // 2
    paste_y = (target_h - new_h) // 2
    padded.paste(resized, (paste_x, paste_y))
    
    return padded

class ResizePadTransform:
    def __init__(self, target_h=TARGET_HEIGHT, target_w=TARGET_WIDTH):
        self.target_h = target_h
        self.target_w = target_w
        
    def __call__(self, img):
        return resize_and_pad(img, self.target_h, self.target_w)

def get_transforms(is_training=True):
    if is_training:
        return T.Compose([
            ResizePadTransform(TARGET_HEIGHT, TARGET_WIDTH),
            T.RandomRotation(degrees=(-8, 8), fill=255),
            T.RandomAffine(
                degrees=0,
                translate=(0.05, 0.05),
                scale=(0.95, 1.05),
                shear=(-5, 5),
                fill=255
            ),
            T.ColorJitter(brightness=0.2, contrast=0.2),
            T.ToTensor(),
            T.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
    else:
        return T.Compose([
            ResizePadTransform(TARGET_HEIGHT, TARGET_WIDTH),
            T.ToTensor(),
            T.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])

class PrescriptionDataset(Dataset):
    def __init__(self, df: pd.DataFrame, class_to_idx: dict, generic_to_idx: dict = None, transform=None):
        self.df = df.reset_index(drop=True)
        self.class_to_idx = class_to_idx
        self.generic_to_idx = generic_to_idx
        self.transform = transform

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        img_path = row['full_image_path']
        
        try:
            image = Image.open(img_path)
        except Exception as e:
            # Fallback blank image
            image = Image.new('RGB', (TARGET_WIDTH, TARGET_HEIGHT), (255, 255, 255))
            
        if self.transform:
            image_tensor = self.transform(image)
        else:
            image_tensor = get_transforms(is_training=False)(image)
            
        label_med = self.class_to_idx[row['MEDICINE_NAME']]
        
        item = {
            'image': image_tensor,
            'label': torch.tensor(label_med, dtype=torch.long),
            'medicine_name': row['MEDICINE_NAME'],
            'generic_name': row['GENERIC_NAME'],
            'image_path': img_path
        }
        
        if self.generic_to_idx and row['GENERIC_NAME'] in self.generic_to_idx:
            item['generic_label'] = torch.tensor(self.generic_to_idx[row['GENERIC_NAME']], dtype=torch.long)
            
        return item
