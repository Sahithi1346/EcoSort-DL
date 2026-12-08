"""
EcoSort AI — FastAPI Backend
Exposes PyTorch waste classification, sample testing, category guides,
and model benchmark metrics as a clean REST API for the React frontend.
"""

import os
import sys
import time
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from src.predict import CLASSES, _get_item_classifier, get_cached_model, predict_waste_image
from src.recommendations import get_recommendation


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Warm up default model and item classifier at startup so first scan is fast."""
    try:
        import torch
        dev = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        get_cached_model("densenet121", device=dev)
        _get_item_classifier(dev)
    except Exception:
        pass
    yield


app = FastAPI(
    title="EcoSort AI API",
    description="Intelligent Waste Classification and Segregation REST API",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def disable_html_cache(request, call_next):
    response = await call_next(request)
    if request.url.path in ("/", "/index.html"):
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    return response

ASSETS_DIR = os.path.join(PROJECT_ROOT, "assets")
if os.path.isdir(ASSETS_DIR):
    app.mount("/assets", StaticFiles(directory=ASSETS_DIR), name="assets")

VALID_MODELS = {"densenet121", "resnet18", "custom_cnn"}


class SamplePredictRequest(BaseModel):
    sample_name: str
    model_name: str = "densenet121"


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "classes": CLASSES,
        "models": sorted(VALID_MODELS),
    }


@app.post("/api/predict")
async def predict_upload(
    file: UploadFile = File(...),
    model_name: str = Form("densenet121"),
):
    clean_model = model_name.lower().strip()
    if clean_model not in VALID_MODELS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid model_name '{model_name}'. Choose from {sorted(VALID_MODELS)}.",
        )

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        t0 = time.perf_counter()
        result = predict_waste_image(image_bytes, model_name=clean_model)
        result["inference_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)
        return result
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}") from exc


@app.post("/api/predict-sample")
def predict_sample(payload: SamplePredictRequest):
    clean_model = payload.model_name.lower().strip()
    if clean_model not in VALID_MODELS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid model_name '{payload.model_name}'.",
        )

    sample = payload.sample_name.lower().strip()
    if sample not in CLASSES:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown sample '{payload.sample_name}'. Choose from {CLASSES}.",
        )

    sample_path = os.path.join(ASSETS_DIR, f"{sample}.jpg")
    if not os.path.exists(sample_path):
        raise HTTPException(status_code=404, detail=f"Sample image not found: {sample}.jpg")

    try:
        t0 = time.perf_counter()
        result = predict_waste_image(sample_path, model_name=clean_model)
        result["inference_ms"] = round((time.perf_counter() - t0) * 1000.0, 2)
        result["sample_image"] = f"/assets/{sample}.jpg"
        return result
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}") from exc


@app.get("/api/categories")
def get_categories():
    categories = []
    for cls in CLASSES:
        rec = get_recommendation(cls)
        rec["key"] = cls
        rec["image_url"] = f"/assets/{cls}.jpg"
        categories.append(rec)
    return {"categories": categories}


@app.get("/api/metrics")
def get_metrics():
    import json

    eval_path = os.path.join(PROJECT_ROOT, "models", "evaluation_results.json")
    if not os.path.exists(eval_path):
        raise HTTPException(status_code=404, detail="evaluation_results.json not found.")

    with open(eval_path, "r", encoding="utf-8") as f:
        evaluation = json.load(f)

    histories = {}
    for model_key in ["densenet121", "resnet18", "custom_cnn"]:
        hist_path = os.path.join(PROJECT_ROOT, "models", f"{model_key}_history.json")
        if os.path.exists(hist_path):
            with open(hist_path, "r", encoding="utf-8") as f:
                histories[model_key] = json.load(f)

    return {
        "evaluation": evaluation,
        "histories": histories,
    }


FRONTEND_DIST = os.path.join(PROJECT_ROOT, "frontend", "dist")
if os.path.isdir(FRONTEND_DIST):
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")

