import os
import glob
import pandas as pd
from collections import Counter
from PIL import Image

YOLO_ROOT = r"G:\capstoreproject\medicalModel\xray_all_model\fracatlas_yolo"
OUT_DIR = r"G:\capstoreproject\medicalModel\additional_research_audit\yolo_dataset_verification"
os.makedirs(OUT_DIR, exist_ok=True)

splits = ['train', 'val', 'test']

distribution_rows = []
annotation_stats_rows = []
missing_files_rows = []
all_image_names = {}
all_label_names = {}

for split in splits:
    img_dir = os.path.join(YOLO_ROOT, "images", split)
    lbl_dir = os.path.join(YOLO_ROOT, "labels", split)
    
    img_files = sorted([f for f in os.listdir(img_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp'))])
    lbl_files = sorted([f for f in os.listdir(lbl_dir) if f.lower().endswith('.txt')])
    
    img_stems = {os.path.splitext(f)[0]: f for f in img_files}
    lbl_stems = {os.path.splitext(f)[0]: f for f in lbl_files}
    
    all_image_names[split] = img_stems
    all_label_names[split] = lbl_stems
    
    # Check missing
    missing_lbl_for_img = set(img_stems.keys()) - set(lbl_stems.keys())
    missing_img_for_lbl = set(lbl_stems.keys()) - set(img_stems.keys())
    
    for stem in missing_lbl_for_img:
        missing_files_rows.append({
            "split": split,
            "filename": img_stems[stem],
            "file_type": "Image without Label",
            "reason": "Missing .txt annotation file"
        })
    for stem in missing_img_for_lbl:
        missing_files_rows.append({
            "split": split,
            "filename": lbl_stems[stem],
            "file_type": "Label without Image",
            "reason": "Missing corresponding image file"
        })
        
    # Analyze annotations
    total_boxes = 0
    empty_files = 0
    invalid_boxes = 0
    box_counts_per_image = []
    box_widths = []
    box_heights = []
    classes_seen = Counter()
    
    for lf in lbl_files:
        lpath = os.path.join(lbl_dir, lf)
        with open(lpath, 'r', encoding='utf-8') as f:
            lines = [line.strip() for line in f if line.strip()]
        
        n_boxes = len(lines)
        box_counts_per_image.append(n_boxes)
        if n_boxes == 0:
            empty_files += 1
            missing_files_rows.append({
                "split": split,
                "filename": lf,
                "file_type": "Empty Label",
                "reason": "Annotation file contains 0 bounding boxes"
            })
            
        for line_num, line in enumerate(lines, 1):
            parts = line.split()
            if len(parts) != 5:
                invalid_boxes += 1
                continue
            cls_id, xc, yc, w, h = parts[0], float(parts[1]), float(parts[2]), float(parts[3]), float(parts[4])
            classes_seen[cls_id] += 1
            total_boxes += 1
            box_widths.append(w)
            box_heights.append(h)
            # Coordinate check: must be normalized in (0, 1]
            if not (0 <= xc <= 1 and 0 <= yc <= 1 and 0 < w <= 1 and 0 < h <= 1):
                invalid_boxes += 1
                missing_files_rows.append({
                    "split": split,
                    "filename": f"{lf}:line{line_num}",
                    "file_type": "Invalid BBox Coordinates",
                    "reason": f"Coordinates out of bounds: xc={xc}, yc={yc}, w={w}, h={h}"
                })
                
    distribution_rows.append({
        "Split": split.capitalize(),
        "Number of Images": len(img_files),
        "Number of Labels": len(lbl_files),
        "Fracture Instances": total_boxes
    })
    
    box_dist = Counter(box_counts_per_image)
    annotation_stats_rows.append({
        "Split": split.capitalize(),
        "Images": len(img_files),
        "Total_Instances": total_boxes,
        "Empty_Label_Files": empty_files,
        "Invalid_Annotations": invalid_boxes,
        "Avg_Instances_Per_Image": round(total_boxes / len(img_files), 3) if img_files else 0,
        "Images_With_1_Box": box_dist.get(1, 0),
        "Images_With_2_Boxes": box_dist.get(2, 0),
        "Images_With_3_Boxes": box_dist.get(3, 0),
        "Images_With_4+_Boxes": sum(v for k, v in box_dist.items() if k >= 4),
        "Avg_BBox_Width": round(sum(box_widths)/len(box_widths), 4) if box_widths else 0,
        "Avg_BBox_Height": round(sum(box_heights)/len(box_heights), 4) if box_heights else 0
    })

# Total row
total_img = sum(r["Number of Images"] for r in distribution_rows)
total_lbl = sum(r["Number of Labels"] for r in distribution_rows)
total_inst = sum(r["Fracture Instances"] for r in distribution_rows)

distribution_rows.append({
    "Split": "Total",
    "Number of Images": total_img,
    "Number of Labels": total_lbl,
    "Fracture Instances": total_inst
})

df_dist = pd.DataFrame(distribution_rows)
df_dist.to_csv(os.path.join(OUT_DIR, "yolo_dataset_distribution.csv"), index=False)

df_stats = pd.DataFrame(annotation_stats_rows)
df_stats.to_csv(os.path.join(OUT_DIR, "yolo_annotation_statistics.csv"), index=False)

# Check cross-split duplicate images
duplicate_rows = []
pairs = [('train', 'val'), ('train', 'test'), ('val', 'test')]
for s1, s2 in pairs:
    shared = set(all_image_names[s1].keys()) & set(all_image_names[s2].keys())
    for stem in shared:
        duplicate_rows.append({
            "image_stem": stem,
            "split_1": s1,
            "split_2": s2,
            "file_1": all_image_names[s1][stem],
            "file_2": all_image_names[s2][stem]
        })

df_dup = pd.DataFrame(duplicate_rows if duplicate_rows else [{"image_stem": "None", "split_1": "None", "split_2": "None", "file_1": "None", "file_2": "None"}])
df_dup.to_csv(os.path.join(OUT_DIR, "yolo_duplicate_check.csv"), index=False)

df_missing = pd.DataFrame(missing_files_rows if missing_files_rows else [{"split": "None", "filename": "None", "file_type": "None", "reason": "No missing or invalid files found"}])
df_missing.to_csv(os.path.join(OUT_DIR, "yolo_missing_files.csv"), index=False)

print("YOLO dataset verification script completed successfully.")
print(df_dist.to_string(index=False))
