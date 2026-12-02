import os
import sys
import torch_loader
import torch
import torch.nn as nn
import torchvision.models as models

class PrescriptionOCRNet(nn.Module):
    """
    Deep Convolutional Network for Medical Prescription Word Recognition.
    Uses a ResNet-18 backbone with Adaptive Average Pooling and a classification head.
    """
    def __init__(self, num_classes=78, num_generic_classes=15, pretrained=True, dropout=0.3):
        super(PrescriptionOCRNet, self).__init__()
        
        # Load backbone
        weights = models.ResNet18_Weights.DEFAULT if pretrained else None
        base_model = models.resnet18(weights=weights)
        
        # Extract convolutional layers
        self.conv1 = base_model.conv1
        self.bn1 = base_model.bn1
        self.relu = base_model.relu
        self.maxpool = base_model.maxpool
        
        self.layer1 = base_model.layer1
        self.layer2 = base_model.layer2
        self.layer3 = base_model.layer3
        self.layer4 = base_model.layer4
        
        self.avgpool = nn.AdaptiveAvgPool2d((1, 1))
        
        in_features = base_model.fc.in_features  # 512
        
        # Classification head for medicine brand name
        self.classifier = nn.Sequential(
            nn.Dropout(p=dropout),
            nn.Linear(in_features, 256),
            nn.BatchNorm1d(256),
            nn.ReLU(inplace=True),
            nn.Dropout(p=dropout / 2),
            nn.Linear(256, num_classes)
        )
        
        # Auxiliary head for generic chemical name
        self.generic_classifier = nn.Sequential(
            nn.Dropout(p=dropout),
            nn.Linear(in_features, 128),
            nn.ReLU(inplace=True),
            nn.Linear(128, num_generic_classes)
        ) if num_generic_classes else None

    def forward_features(self, x):
        x = self.conv1(x)
        x = self.bn1(x)
        x = self.relu(x)
        x = self.maxpool(x)

        x = self.layer1(x)
        x = self.layer2(x)
        x = self.layer3(x)
        x = self.layer4(x)

        x = self.avgpool(x)
        features = torch.flatten(x, 1)
        return features

    def forward(self, x, return_generic=False):
        features = self.forward_features(x)
        med_logits = self.classifier(features)
        
        if return_generic and self.generic_classifier is not None:
            generic_logits = self.generic_classifier(features)
            return med_logits, generic_logits
            
        return med_logits

    def predict_topk(self, x, k=5):
        """
        Runs inference and returns Top-K predictions with probabilities.
        """
        self.eval()
        with torch.no_grad():
            logits = self.forward(x)
            probs = torch.softmax(logits, dim=-1)
            topk_probs, topk_indices = torch.topk(probs, k=k, dim=-1)
        return topk_indices, topk_probs
