"""
EcoSort AI - Fast Fine-Grained Item Classifier Trainer
Extracts 1024-dim DenseNet-121 features from TACO crops in processed_dataset/
and trains a lightweight linear item head (models/item_classifier.pth).
"""

import os
import sys
import json
import torch
import torch.nn as nn
from PIL import Image
from torchvision import models, transforms
from torch.utils.data import DataLoader, TensorDataset

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from src.dataset_loader import IMAGENET_MEAN, IMAGENET_STD

TACO_ANN = os.path.join(PROJECT_ROOT, "Dataset", "TACO-master", "TACO-master", "data", "annotations.json")
PROCESSED_DIR = os.path.join(PROJECT_ROOT, "processed_dataset")
MODELS_DIR = os.path.join(PROJECT_ROOT, "models")

# Map TACO category names -> clean human-readable fine-grained item labels + parent class
ITEM_MAP = {
    # Plastic
    "Clear plastic bottle": ("Plastic Bottle", "plastic"),
    "Other plastic bottle": ("Plastic Bottle", "plastic"),
    "Plastic film": ("Plastic Cover / Bag", "plastic"),
    "Single-use carrier bag": ("Plastic Cover / Bag", "plastic"),
    "Garbage bag": ("Plastic Cover / Bag", "plastic"),
    "Other plastic wrapper": ("Plastic Wrapper", "plastic"),
    "Crisp packet": ("Plastic Wrapper", "plastic"),
    "Disposable plastic cup": ("Plastic Cup / Lid", "plastic"),
    "Plastic lid": ("Plastic Cup / Lid", "plastic"),
    "Plastic bottle cap": ("Plastic Cup / Lid", "plastic"),
    "Other plastic container": ("Plastic Container", "plastic"),
    "Tupperware": ("Plastic Container", "plastic"),
    "Spread tub": ("Plastic Container", "plastic"),
    "Plastic straw": ("Plastic Straw / Utensil", "plastic"),
    "Plastic utensils": ("Plastic Straw / Utensil", "plastic"),
    "Styrofoam piece": ("Styrofoam / Foam", "plastic"),
    "Other plastic": ("Plastic Item", "plastic"),
    # Paper
    "Paper cup": ("Paper Cup", "paper"),
    "Normal paper": ("Paper / Newspaper", "paper"),
    "Magazine paper": ("Paper / Newspaper", "paper"),
    "Wrapping paper": ("Paper / Newspaper", "paper"),
    "Paper bag": ("Paper Bag", "paper"),
    "Tissues": ("Paper / Newspaper", "paper"),
    # Cardboard
    "Corrugated carton": ("Cardboard Box", "cardboard"),
    "Other carton": ("Cardboard Carton", "cardboard"),
    "Drink carton": ("Drink Carton", "cardboard"),
    "Egg carton": ("Cardboard Carton", "cardboard"),
    "Toilet tube": ("Cardboard Tube", "cardboard"),
    # Metal
    "Drink can": ("Metal Drink Can", "metal"),
    "Food Can": ("Metal Food Can", "metal"),
    "Aluminium foil": ("Aluminium Foil", "metal"),
    "Metal bottle cap": ("Metal Cap / Tab", "metal"),
    "Pop tab": ("Metal Cap / Tab", "metal"),
    "Scrap metal": ("Metal Scrap", "metal"),
    # Glass
    "Glass bottle": ("Glass Bottle", "glass"),
    "Glass jar": ("Glass Jar", "glass"),
    "Broken glass": ("Broken Glass", "glass"),
    "Glass cup": ("Glass Cup", "glass"),
    # Trash
    "Food waste": ("Food Waste", "trash"),
    "Cigarette": ("Cigarette / Litter", "trash"),
    "Unlabeled litter": ("Mixed Trash / Litter", "trash"),
    "Shoe": ("Old Shoe / Textile", "trash"),
    "Battery": ("Battery / E-Waste", "trash"),
}


def main():
    with open(TACO_ANN, "r", encoding="utf-8") as f:
        anns = json.load(f)

    cats = {c["id"]: c["name"] for c in anns["categories"]}
    ann_to_item = {}
    for ann in anns["annotations"]:
        cname = cats.get(ann["category_id"], "")
        if cname in ITEM_MAP:
            ann_to_item[str(ann["id"])] = ITEM_MAP[cname]

    # Find saved taco_<ann_id>.jpg files in processed_dataset/train
    samples = []
    train_root = os.path.join(PROCESSED_DIR, "train")
    for cls_dir in os.listdir(train_root):
        full_cls = os.path.join(train_root, cls_dir)
        if not os.path.isdir(full_cls):
            continue
        for fn in os.listdir(full_cls):
            if fn.startswith("taco_") and fn.endswith(".jpg"):
                ann_id = fn[5:-4]
                if ann_id in ann_to_item:
                    item_label, parent_cls = ann_to_item[ann_id]
                    samples.append((os.path.join(full_cls, fn), item_label, parent_cls))

    item_names = sorted({s[1] for s in samples})
    item_to_idx = {name: i for i, name in enumerate(item_names)}
    item_to_parent = {s[1]: s[2] for s in samples}
    print(f"Found {len(samples)} labeled TACO crops across {len(item_names)} item classes.")

    # Feature extractor: pretrained DenseNet-121 backbone
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    backbone = models.densenet121(weights=models.DenseNet121_Weights.IMAGENET1K_V1)
    backbone.classifier = nn.Identity()
    backbone.to(device)
    backbone.eval()

    tf = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])

    feats_list = []
    labels_list = []
    batch_imgs = []
    batch_lbls = []

    with torch.no_grad():
        for i, (fp, item_label, _) in enumerate(samples):
            try:
                img = Image.open(fp).convert("RGB")
                batch_imgs.append(tf(img))
                batch_lbls.append(item_to_idx[item_label])
            except Exception:
                continue

            if len(batch_imgs) == 64 or i == len(samples) - 1:
                x = torch.stack(batch_imgs).to(device)
                f_vec = backbone(x).cpu()
                feats_list.append(f_vec)
                labels_list.extend(batch_lbls)
                batch_imgs.clear()
                batch_lbls.clear()

    X = torch.cat(feats_list, dim=0)
    y = torch.tensor(labels_list, dtype=torch.long)
    print(f"Extracted features: {X.shape}. Training linear item head...")

    head = nn.Linear(X.shape[1], len(item_names))
    opt = torch.optim.AdamW(head.parameters(), lr=2e-3, weight_decay=1e-4)
    crit = nn.CrossEntropyLoss()
    ds = TensorDataset(X, y)
    dl = DataLoader(ds, batch_size=128, shuffle=True)

    head.train()
    for epoch in range(25):
        correct = 0
        for bx, by in dl:
            opt.zero_grad()
            out = head(bx)
            loss = crit(out, by)
            loss.backward()
            opt.step()
            correct += (out.argmax(1) == by).sum().item()
    print(f"Final train accuracy on {len(item_names)} items: {correct / len(y) * 100:.2f}%")

    os.makedirs(MODELS_DIR, exist_ok=True)
    torch.save(
        {
            "state_dict": head.state_dict(),
            "item_names": item_names,
            "item_to_parent": item_to_parent,
        },
        os.path.join(MODELS_DIR, "item_classifier.pth"),
    )
    print("Saved models/item_classifier.pth")


if __name__ == "__main__":
    main()
