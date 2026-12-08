"""
EcoSort AI - Inference & Prediction Engine
Loads model checkpoints, applies standard image preprocessing, computes softmax probabilities,
and connects predictions to the recommendation engine.
"""

import os
import sys
import io

# Ensure project root is in sys.path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import torch
import numpy as np
from PIL import Image
from typing import Dict, Any, Optional, Tuple, Union
from torchvision import transforms

from src.custom_cnn import build_custom_cnn
from src.resnet_model import build_resnet18
from src.densenet_model import build_densenet121
from src.recommendations import get_recommendation
from src.dataset_loader import CLASSES, IMAGENET_MEAN, IMAGENET_STD

MODELS_DIR = "models"

# Standard inference transform
INFERENCE_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224), interpolation=transforms.InterpolationMode.BILINEAR),
    transforms.ToTensor(),
    transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
])

# Global model cache to avoid reloading weights repeatedly in Streamlit
_LOADED_MODELS: Dict[str, torch.nn.Module] = {}
_ITEM_MODEL_CACHE: Dict[str, Any] = {}


def _get_item_classifier(device: torch.device):
    """Loads and caches the fine-grained 30-item classifier head + feature backbone."""
    key = device.type
    if key in _ITEM_MODEL_CACHE:
        return _ITEM_MODEL_CACHE[key]

    ckpt_path = os.path.join(MODELS_DIR, "item_classifier.pth")
    if not os.path.exists(ckpt_path):
        return None

    from torchvision import models
    import torch.nn as nn

    ckpt = torch.load(ckpt_path, map_location=device)
    item_names = ckpt["item_names"]
    item_to_parent = ckpt["item_to_parent"]

    backbone = models.densenet121(weights=models.DenseNet121_Weights.IMAGENET1K_V1)
    backbone.classifier = nn.Identity()
    backbone.to(device)
    backbone.eval()

    head = nn.Linear(1024, len(item_names))
    head.load_state_dict(ckpt["state_dict"])
    head.to(device)
    head.eval()

    _ITEM_MODEL_CACHE[key] = (backbone, head, item_names, item_to_parent)
    return _ITEM_MODEL_CACHE[key]


def get_cached_model(model_name: str, device: Optional[torch.device] = None) -> torch.nn.Module:
    """Loads and caches the model checkpoint in memory for fast repeated inference."""
    global _LOADED_MODELS

    if device is None:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    clean_name = model_name.lower().strip()
    cache_key = f"{clean_name}_{device.type}"

    if cache_key in _LOADED_MODELS:
        return _LOADED_MODELS[cache_key]

    ckpt_path = os.path.join(MODELS_DIR, f"{clean_name}_best.pth")
    if not os.path.exists(ckpt_path):
        raise FileNotFoundError(f"Model checkpoint not found: {ckpt_path}")

    # Build architecture
    if clean_name in ["custom_cnn", "cnn"]:
        model = build_custom_cnn(num_classes=len(CLASSES))
    elif clean_name in ["resnet18", "resnet"]:
        model = build_resnet18(num_classes=len(CLASSES), pretrained=False)
    elif clean_name in ["densenet121", "densenet"]:
        model = build_densenet121(num_classes=len(CLASSES), pretrained=False)
    else:
        raise ValueError(f"Unknown model name: {model_name}")

    checkpoint = torch.load(ckpt_path, map_location=device)
    state_dict = checkpoint["state_dict"] if "state_dict" in checkpoint else checkpoint
    model.load_state_dict(state_dict)
    model.to(device)
    model.eval()

    _LOADED_MODELS[cache_key] = model
    return model


def predict_waste_image(
    image_input: Union[str, bytes, Image.Image],
    model_name: str = "resnet18",
    device: Optional[torch.device] = None,
) -> Dict[str, Any]:
    """
    Takes an image file path, raw bytes, or PIL Image,
    runs inference using the specified model, and returns
    predicted category, confidence, all class probabilities,
    dustbin recommendation, disposal instructions, and environmental tip.
    """
    if device is None:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    # Load PIL image
    if isinstance(image_input, str):
        pil_img = Image.open(image_input).convert("RGB")
    elif isinstance(image_input, bytes):
        pil_img = Image.open(io.BytesIO(image_input)).convert("RGB")
    elif isinstance(image_input, Image.Image):
        pil_img = image_input.convert("RGB")
    else:
        raise TypeError(f"Unsupported image_input type: {type(image_input)}")

    # Batch full image + 5 key regions (4 quadrants + center) in one single forward pass
    iw, ih = pil_img.size
    regions = [
        ("Top-Left", pil_img.crop((0, 0, iw // 2, ih // 2))),
        ("Top-Right", pil_img.crop((iw // 2, 0, iw, ih // 2))),
        ("Bottom-Left", pil_img.crop((0, ih // 2, iw // 2, ih))),
        ("Bottom-Right", pil_img.crop((iw // 2, ih // 2, iw, ih))),
        ("Center", pil_img.crop((iw // 4, ih // 4, (3 * iw) // 4, (3 * ih) // 4))),
    ]
    all_tensors = torch.stack(
        [INFERENCE_TRANSFORM(pil_img)] + [INFERENCE_TRANSFORM(r_img) for _, r_img in regions]
    ).to(device)

    model = get_cached_model(model_name, device=device)
    with torch.inference_mode():
        all_logits = model(all_tensors)
        all_probs = torch.softmax(all_logits, dim=1).cpu().numpy()

    probabilities = all_probs[0]
    pred_idx = int(np.argmax(probabilities))
    pred_class = CLASSES[pred_idx]
    confidence = float(probabilities[pred_idx]) * 100.0

    class_probabilities = {
        cls_name: round(float(prob) * 100.0, 2)
        for cls_name, prob in zip(CLASSES, probabilities)
    }

    # Retrieve recommendation and disposal guidance
    rec_info = get_recommendation(pred_class)

    # Pick best region crop per detected category.
    # If full-image confidence is very high (>=85%), require stronger region confidence (>=70%)
    # so single-item photos don't trigger false multi-category cards from partial corner crops.
    region_min_conf = 70.0 if confidence >= 85.0 else 48.0
    best_by_cat: Dict[str, Tuple[int, str, float]] = {}
    for idx, (loc, _) in enumerate(regions):
        probs_i = all_probs[idx + 1]
        c_idx = int(np.argmax(probs_i))
        c_conf = float(probs_i[c_idx]) * 100.0
        if c_conf < region_min_conf:
            continue
        c_name = CLASSES[c_idx]
        if c_name not in best_by_cat or c_conf > best_by_cat[c_name][2]:
            best_by_cat[c_name] = (idx, loc, c_conf)

    # Fine-grained item prediction: run item_bundle ONLY on full image + winning region crops
    detected_item = rec_info["category_title"]
    item_confidence = round(confidence, 2)
    item_bundle = _get_item_classifier(device)

    winning_cats = list(best_by_cat.keys())
    is_mixed_pile = len(winning_cats) > 1 or (len(winning_cats) == 1 and winning_cats[0] != pred_class)

    item_logits_full = None
    item_logits_regions: Dict[str, torch.Tensor] = {}
    if item_bundle is not None:
        backbone, head, item_names, item_to_parent = item_bundle
        item_batch_tensors = [all_tensors[0]]
        batch_cats: list[str] = []
        if is_mixed_pile:
            for c_name in winning_cats:
                reg_idx = best_by_cat[c_name][0]
                item_batch_tensors.append(all_tensors[reg_idx + 1])
                batch_cats.append(c_name)
        with torch.inference_mode():
            feats = backbone(torch.stack(item_batch_tensors))
            i_logits = head(feats)
        item_logits_full = i_logits[0]
        for b_i, c_name in enumerate(batch_cats):
            item_logits_regions[c_name] = i_logits[b_i + 1]

        valid_indices = [
            i for i, name in enumerate(item_names)
            if item_to_parent.get(name) == pred_class
        ]
        if valid_indices:
            sub_logits = item_logits_full[valid_indices]
            sub_probs = torch.softmax(sub_logits, dim=0).cpu().numpy()
            best_sub = int(np.argmax(sub_probs))
            sub_conf = float(sub_probs[best_sub]) * 100.0
            if sub_conf >= 45.0:
                detected_item = item_names[valid_indices[best_sub]]
                item_confidence = round(sub_conf, 2)

    seen_items: Dict[Tuple[str, str], Dict[str, Any]] = {}
    for c_name, (reg_idx, loc, c_conf) in best_by_cat.items():
        c_rec = get_recommendation(c_name)
        r_item = str(c_rec["category_title"])
        if c_name in item_logits_regions and item_bundle is not None:
            _, _, item_names, item_to_parent = item_bundle
            valid_idx = [i for i, n in enumerate(item_names) if item_to_parent.get(n) == c_name]
            if valid_idx:
                sub_p = torch.softmax(item_logits_regions[c_name][valid_idx], dim=0).cpu().numpy()
                best_s = int(np.argmax(sub_p))
                if float(sub_p[best_s]) * 100.0 >= 45.0:
                    r_item = str(item_names[valid_idx[best_s]])

        key = (c_name, r_item)
        prev_conf = float(seen_items[key]["confidence"]) if key in seen_items else -1.0
        if key not in seen_items or c_conf > prev_conf:
            seen_items[key] = {
                "item": r_item,
                "category": c_rec["category_title"],
                "predicted_class": c_name,
                "confidence": round(c_conf, 1),
                "dustbin": c_rec["dustbin"],
                "bin_type": c_rec["bin_type"],
                "region": loc,
            }

    multi_items = sorted(seen_items.values(), key=lambda x: float(x["confidence"]), reverse=True)
    distinct_categories = sorted({str(m["category"]) for m in multi_items})
    if len(distinct_categories) <= 1:
        multi_items = []

    # Group detected items by dustbin for mixed-trash sorting guidance
    blue_bin_items = [m for m in multi_items if m["bin_type"] == "dry"]
    green_or_other_items = [m for m in multi_items if m["bin_type"] != "dry"]

    return {
        "predicted_class": pred_class,
        "predicted_title": rec_info["category_title"],
        "detected_item": detected_item,
        "item_confidence": item_confidence,
        "multi_items": multi_items,
        "distinct_categories": distinct_categories,
        "bin_summary": {
            "blue_bin": blue_bin_items,
            "other_bin": green_or_other_items,
        },
        "confidence": round(confidence, 2),
        "class_probabilities": class_probabilities,
        "model_used": model_name,
        "dustbin": rec_info["dustbin"],
        "dustbin_color": rec_info["dustbin_color"],
        "bin_type": rec_info["bin_type"],
        "bin_icon": rec_info["bin_icon"],
        "verification_required": rec_info["verification_required"],
        "instructions": rec_info["instructions"],
        "detailed_steps": rec_info.get("detailed_steps", rec_info["instructions"]),
        "environmental_tip": rec_info["environmental_tip"],
        "recyclability": rec_info["recyclability"],
        "decomposition_time": rec_info.get("decomposition_time", "N/A"),
        "material_profile": rec_info.get("material_profile", ""),
        "accepted_examples": rec_info.get("accepted_examples", []),
        "rejected_examples": rec_info.get("rejected_examples", []),
        "recycling_process": rec_info.get("recycling_process", ""),
        "environmental_savings": rec_info.get("environmental_savings", {}),
    }


if __name__ == "__main__":
    print("Inference module ready. CLASSES:", CLASSES)
