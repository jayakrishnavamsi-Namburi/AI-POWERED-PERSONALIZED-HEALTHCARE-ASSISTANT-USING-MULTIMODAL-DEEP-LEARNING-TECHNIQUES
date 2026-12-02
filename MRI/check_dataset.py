import os

DATASET_DIR = "dataset"

splits = ["Training", "Testing"]

for split in splits:
    split_path = os.path.join(DATASET_DIR, split)

    print()
    print(split)
    print("=" * 40)

    if not os.path.exists(split_path):
        print(f"Folder not found: {split_path}")
        continue

    total_images = 0

    for class_name in sorted(os.listdir(split_path)):
        class_path = os.path.join(split_path, class_name)

        if os.path.isdir(class_path):
            images = [
                file for file in os.listdir(class_path)
                if file.lower().endswith((".jpg", ".jpeg", ".png"))
            ]

            print(f"{class_name:15} : {len(images)} images")
            total_images += len(images)

    print("-" * 40)
    print(f"Total images   : {total_images}")