import torch

from dataset import XRayDataset, transform, BODY_PARTS


# ============================================================
# CREATE DATASET
# ============================================================

dataset = XRayDataset(
    "dataset/train_metadata.csv",
    transform=transform
)


print("=" * 60)
print("PYTORCH DATASET TEST")
print("=" * 60)

print("\nDataset size:")
print(len(dataset))


# ============================================================
# LOAD FIRST SAMPLE
# ============================================================

image, labels = dataset[0]


print("\nIMAGE")
print("-" * 60)

print("Shape:", image.shape)
print("Datatype:", image.dtype)
print("Min:", image.min().item())
print("Max:", image.max().item())


print("\nLABEL")
print("-" * 60)

print("Shape:", labels.shape)
print("Datatype:", labels.dtype)


# ============================================================
# DISPLAY ACTIVE LABELS
# ============================================================

print("\nACTIVE BODY PARTS")
print("-" * 60)

active = torch.where(labels == 1)[0]

for class_id in active:

    class_id = class_id.item()

    print(
        f"{class_id}: {BODY_PARTS[class_id]}"
    )


# ============================================================
# TEST MULTI-LABEL SAMPLES
# ============================================================

print("\nTESTING MULTI-LABEL SAMPLES")
print("-" * 60)

multi_label_count = 0

for i in range(len(dataset)):

    _, y = dataset[i]

    if y.sum().item() > 1:

        print(
            f"Sample {i}:",
            torch.where(y == 1)[0].tolist()
        )

        multi_label_count += 1

        if multi_label_count >= 5:
            break


print("\n" + "=" * 60)
print("DATASET TEST COMPLETE")
print("=" * 60)