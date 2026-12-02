import sys
import os
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image

MODEL_PATH = "models/fracture_fracatlas_resnet18.pth"
IMAGE_SIZE = 224

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")


def create_model():
    model = models.resnet18(weights=None)
    model.fc = nn.Linear(model.fc.in_features, 1)
    return model


def predict(image_path):

    if not os.path.exists(image_path):
        print(f"ERROR: Image not found: {image_path}")
        return

    checkpoint = torch.load(
        MODEL_PATH,
        map_location=DEVICE,
        weights_only=False
    )

    model = create_model()
    model.load_state_dict(checkpoint["model_state_dict"])
    model.to(DEVICE)
    model.eval()

    transform = transforms.Compose([
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225]
        )
    ])

    image = Image.open(image_path).convert("RGB")
    image_tensor = transform(image).unsqueeze(0).to(DEVICE)

    with torch.no_grad():
        output = model(image_tensor)
        probability = torch.sigmoid(output).item()

    print("=" * 60)
    print("FracAtlas Fracture Model")
    print("=" * 60)
    print(f"Image: {image_path}")
    print(f"Device: {DEVICE}")
    print()

    print(f"Fracture probability: {probability * 100:.2f}%")
    print(f"Non-fracture probability: {(1 - probability) * 100:.2f}%")
    print()

    if probability >= 0.5:
        print("Prediction: FRACTURED")
    else:
        print("Prediction: NOT FRACTURED")

    print("=" * 60)


if __name__ == "__main__":

    if len(sys.argv) < 2:
        print("Usage:")
        print('python predict_fracture_fracatlas.py ".\\test_images\\hand.jpg"')
        sys.exit(1)

    predict(sys.argv[1])