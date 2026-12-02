import os
import shutil
import hashlib
import json
import xml.etree.ElementTree as ET
import pandas as pd
import numpy as np

# Set random seed
SEED = 42
np.random.seed(SEED)

RAW_ROOT = r"G:\capstoreproject\medicalModel\xray_all_model\fracatlas\extracted\FracAtlas"
CSV_PATH = os.path.join(RAW_ROOT, "dataset.csv")
IMG_DIR = os.path.join(RAW_ROOT, "images")
XML_DIR = os.path.join(RAW_ROOT, "Annotations", "PASCAL VOC")

UNIFIED_DIR = r"G:\capstoreproject\medicalModel\xray_all_model\fracatlas_unified"
YOLO_UNIFIED_DIR = r"G:\capstoreproject\medicalModel\xray_all_model\fracatlas_yolo_unified"
os.makedirs(UNIFIED_DIR, exist_ok=True)
os.makedirs(YOLO_UNIFIED_DIR, exist_ok=True)

for s in ["train", "val", "test"]:
    os.makedirs(os.path.join(YOLO_UNIFIED_DIR, "images", s), exist_ok=True)
    os.makedirs(os.path.join(YOLO_UNIFIED_DIR, "labels", s), exist_ok=True)

df = pd.read_csv(CSV_PATH)
print(f"Total raw records in dataset.csv: {len(df)}")

# 1. Compute SHA-256 hash for every image
hashes = {}
dup_info = {}

records = []
for _, row in df.iterrows():
    img_id = row['image_id']
    sub = 'Fractured' if row['fractured'] == 1 else 'Non_fractured'
    p = os.path.join(IMG_DIR, sub, img_id)
    with open(p, 'rb') as f:
        h = hashlib.sha256(f.read()).hexdigest()
    
    is_dup = False
    dup_of = None
    if h in hashes:
        is_dup = True
        dup_of = hashes[h]
        dup_info[img_id] = dup_of
    else:
        hashes[h] = img_id
        
    # Parse bounding boxes from XML
    boxes = []
    xml_p = os.path.join(XML_DIR, img_id.replace('.jpg', '.xml'))
    if os.path.exists(xml_p):
        try:
            tree = ET.parse(xml_p)
            root = tree.getroot()
            for obj in root.findall('object'):
                name = obj.findtext('name', default='').strip().lower()
                if name in ['fractured', 'fracture']:
                    bnd = obj.find('bndbox')
                    if bnd is not None:
                        boxes.append({
                            'label': 'fracture',
                            'xmin': float(bnd.findtext('xmin')),
                            'ymin': float(bnd.findtext('ymin')),
                            'xmax': float(bnd.findtext('xmax')),
                            'ymax': float(bnd.findtext('ymax'))
                        })
        except Exception as e:
            print(f"Error parsing {xml_p}: {e}")
            
    # Body part helper
    parts = []
    for bp in ['hand', 'leg', 'hip', 'shoulder', 'mixed']:
        if row[bp] == 1: parts.append(bp)
    bp_str = "|".join(parts) if parts else "other"
    
    records.append({
        'image_id': img_id,
        'image_path': p,
        'sha256_hash': h,
        'is_duplicate': is_dup,
        'duplicate_of': dup_of,
        'fractured': int(row['fractured']),
        'body_part': bp_str,
        'hand': int(row['hand']),
        'leg': int(row['leg']),
        'hip': int(row['hip']),
        'shoulder': int(row['shoulder']),
        'mixed': int(row['mixed']),
        'boxes': str(boxes),
        'box_count': len(boxes)
    })

full_df = pd.DataFrame(records)
print(f"Total processed records: {len(full_df)}")
print(f"Duplicate files detected: {full_df['is_duplicate'].sum()}")

# Deduplicate: Keep the first occurrence of each unique SHA-256 hash
unique_df = full_df[~full_df['is_duplicate']].copy().reset_index(drop=True)
print(f"Unique images remaining: {len(unique_df)} (Fractured: {(unique_df['fractured']==1).sum()}, Non-fractured: {(unique_df['fractured']==0).sum()})")

# Stratified Splitting: 70% Train, 15% Val, 15% Test with SEED=42
frac_unique = unique_df[unique_df['fractured'] == 1].sample(frac=1, random_state=SEED).reset_index(drop=True)
norm_unique = unique_df[unique_df['fractured'] == 0].sample(frac=1, random_state=SEED).reset_index(drop=True)

def split_group(grp, r_train=0.70, r_val=0.15):
    n = len(grp)
    n_train = int(n * r_train)
    n_val = int(n * r_val)
    train = grp.iloc[:n_train].copy()
    val = grp.iloc[n_train:n_train + n_val].copy()
    test = grp.iloc[n_train + n_val:].copy()
    train['split'] = 'train'
    val['split'] = 'val'
    test['split'] = 'test'
    return train, val, test

f_train, f_val, f_test = split_group(frac_unique)
n_train, n_val, n_test = split_group(norm_unique)

print(f"Fractured split: Train={len(f_train)}, Val={len(f_val)}, Test={len(f_test)} (Sum={len(f_train)+len(f_val)+len(f_test)})")
print(f"Normal split:    Train={len(n_train)}, Val={len(n_val)}, Test={len(n_test)} (Sum={len(n_train)+len(n_val)+len(n_test)})")

# Combine splits
train_df = pd.concat([f_train, n_train]).sample(frac=1, random_state=SEED).reset_index(drop=True)
val_df = pd.concat([f_val, n_val]).sample(frac=1, random_state=SEED).reset_index(drop=True)
test_df = pd.concat([f_test, n_test]).sample(frac=1, random_state=SEED).reset_index(drop=True)

unified_split_df = pd.concat([train_df, val_df, test_df]).reset_index(drop=True)

# Also assign duplicate copies to the exact same split as their parent so full_df has split info
parent_splits = dict(zip(unified_split_df['image_id'], unified_split_df['split']))
full_df['split'] = full_df.apply(lambda r: parent_splits[r['image_id']] if not r['is_duplicate'] else parent_splits[r['duplicate_of']], axis=1)

# Save unified manifest
unified_manifest_path = os.path.join(UNIFIED_DIR, "unified_fracatlas_split.csv")
unified_split_df.to_csv(unified_manifest_path, index=False)
full_df.to_csv(os.path.join(UNIFIED_DIR, "full_fracatlas_with_duplicates.csv"), index=False)

# Save ResNet-50 split files
train_df.to_csv(os.path.join(UNIFIED_DIR, "train.csv"), index=False)
val_df.to_csv(os.path.join(UNIFIED_DIR, "val.csv"), index=False)
test_df.to_csv(os.path.join(UNIFIED_DIR, "test.csv"), index=False)

print(f"\nResNet-50 Classification Splits:")
print(f"  Train: {len(train_df)} (Fractured: {(train_df['fractured']==1).sum()}, Normal: {(train_df['fractured']==0).sum()})")
print(f"  Val:   {len(val_df)} (Fractured: {(val_df['fractured']==1).sum()}, Normal: {(val_df['fractured']==0).sum()})")
print(f"  Test:  {len(test_df)} (Fractured: {(test_df['fractured']==1).sum()}, Normal: {(test_df['fractured']==0).sum()})")

# 2. Build YOLO11s Dataset from the EXACT SAME fractured subsets
print("\nPopulating Unified YOLO11s Dataset (using exact same image identities)...")

yolo_splits = {
    'train': f_train,
    'val': f_val,
    'test': f_test
}

yolo_stats = []

from PIL import Image

for split_name, s_df in yolo_splits.items():
    img_out_dir = os.path.join(YOLO_UNIFIED_DIR, "images", split_name)
    lbl_out_dir = os.path.join(YOLO_UNIFIED_DIR, "labels", split_name)
    
    total_boxes = 0
    for _, row in s_df.iterrows():
        img_id = row['image_id']
        src_img = row['image_path']
        dst_img = os.path.join(img_out_dir, img_id)
        
        # Copy image if not exists
        if not os.path.exists(dst_img):
            shutil.copy2(src_img, dst_img)
            
        # Get image dimensions
        with Image.open(src_img) as im:
            W, H = im.size
            
        boxes_list = json.loads(row['boxes'].replace("'", '"'))
        lbl_dst = os.path.join(lbl_out_dir, img_id.replace('.jpg', '.txt'))
        
        yolo_lines = []
        for b in boxes_list:
            xmin, ymin, xmax, ymax = b['xmin'], b['ymin'], b['xmax'], b['ymax']
            xc = ((xmin + xmax) / 2.0) / W
            yc = ((ymin + ymax) / 2.0) / H
            w = (xmax - xmin) / W
            h = (ymax - ymin) / H
            yolo_lines.append(f"0 {xc:.6f} {yc:.6f} {w:.6f} {h:.6f}")
            total_boxes += 1
            
        with open(lbl_dst, 'w', encoding='utf-8') as f_out:
            f_out.write("\n".join(yolo_lines) + "\n")
            
    yolo_stats.append({
        'split': split_name,
        'images': len(s_df),
        'instances': total_boxes
    })

print("YOLO dataset populated:")
for st in yolo_stats:
    print(f"  {st['split']}: {st['images']} images, {st['instances']} instances")

# Write data.yaml
data_yaml_path = os.path.join(YOLO_UNIFIED_DIR, "data.yaml")
yolo_path_clean = YOLO_UNIFIED_DIR.replace('\\', '/')
yaml_content = f"""path: {yolo_path_clean}
train: images/train
val: images/val
test: images/test

names:
  0: fracture
"""
with open(data_yaml_path, 'w', encoding='utf-8') as f:
    f.write(yaml_content)

print(f"\nSaved data.yaml to {data_yaml_path}")
print("Unified dataset preparation complete!")
