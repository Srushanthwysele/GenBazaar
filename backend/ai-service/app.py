"""Private HTTP adapter for locally hosted FASHN VTON v1.5 inference.

This service never downloads model weights. Operators must place licensed weights in
FASHN_WEIGHTS_DIR and explicitly enable model loading on a GPU-capable host.
"""

from __future__ import annotations

import base64
import binascii
import hmac
import importlib.util
import io
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, ConfigDict, Field
from starlette.concurrency import run_in_threadpool

MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 25_000_000
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
MODEL_DIR = Path(os.getenv("FASHN_WEIGHTS_DIR", "./weights")).expanduser()
REQUIRE_CUDA = os.getenv("FASHN_REQUIRE_CUDA", "true").lower() != "false"
API_KEY = os.getenv("VTON_SERVICE_API_KEY", "").strip()

Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS


class TryOnPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    person_image: str = Field(min_length=8, max_length=((MAX_IMAGE_BYTES + 2) // 3) * 4)
    person_mime_type: str
    garment_image: str = Field(min_length=8, max_length=((MAX_IMAGE_BYTES + 2) // 3) * 4)
    garment_mime_type: str
    category: Literal["tops", "bottoms", "one-pieces"]


class InferenceRuntime:
    def __init__(self) -> None:
        self.pipeline = None
        self.device = "unavailable"
        self.reason_code = "MODEL_LOADING_DISABLED"
        self.error = "Model loading is disabled. Set VTON_LOAD_MODEL=true on a compatible CUDA host."
        self.model_loading_enabled = os.getenv("VTON_LOAD_MODEL", "false").lower() == "true"
        self.cuda_available: bool | None = None
        self.cuda_memory_bytes = 0
        self.torch_installed = importlib.util.find_spec("torch") is not None
        self.fashn_package_installed = importlib.util.find_spec("fashn_vton") is not None
        self.weights_directory_present = MODEL_DIR.is_dir()
        self.model_weights_present = (MODEL_DIR / "model.safetensors").is_file()

    def load(self) -> None:
        self.model_loading_enabled = os.getenv("VTON_LOAD_MODEL", "false").lower() == "true"
        self.torch_installed = importlib.util.find_spec("torch") is not None
        self.fashn_package_installed = importlib.util.find_spec("fashn_vton") is not None
        self.weights_directory_present = MODEL_DIR.is_dir()
        self.model_weights_present = (MODEL_DIR / "model.safetensors").is_file()
        if not self.model_loading_enabled:
            if not self.torch_installed:
                self.reason_code = "PYTORCH_NOT_INSTALLED"
                self.error = "PyTorch is not installed; model loading is also disabled."
            elif not self.fashn_package_installed:
                self.reason_code = "FASHN_PACKAGE_NOT_INSTALLED"
                self.error = "The fashn_vton package is not installed; model loading is also disabled."
            elif not self.weights_directory_present or not self.model_weights_present:
                self.reason_code = "MODEL_WEIGHTS_NOT_FOUND"
                self.error = "FASHN model weights are missing; model loading is also disabled."
            else:
                self.reason_code = "MODEL_LOADING_DISABLED"
                self.error = "Model loading is disabled. Set VTON_LOAD_MODEL=true on a compatible CUDA host."
            return
        if not self.torch_installed:
            self.reason_code = "PYTORCH_NOT_INSTALLED"
            self.error = "PyTorch is not installed in this service environment."
            return
        try:
            import torch

            self.cuda_available = bool(torch.cuda.is_available())
            if self.cuda_available:
                self.cuda_memory_bytes = int(torch.cuda.get_device_properties(0).total_memory)
            if not MODEL_DIR.is_dir():
                self.reason_code = "WEIGHTS_DIRECTORY_NOT_FOUND"
                self.error = f"Configured weights directory does not exist: {MODEL_DIR}"
                return
            if not self.model_weights_present:
                self.reason_code = "MODEL_WEIGHTS_NOT_FOUND"
                self.error = "The FASHN model.safetensors checkpoint is missing from the configured weights directory."
                return
            if REQUIRE_CUDA and not self.cuda_available:
                self.reason_code = "CUDA_UNAVAILABLE"
                self.error = "CUDA is required by this service configuration, but no CUDA device is available. Model was not loaded."
                return
            if self.cuda_available and self.cuda_memory_bytes < 8 * 1024**3:
                self.reason_code = "INSUFFICIENT_VRAM"
                self.error = "The detected GPU has less than 8 GB VRAM; model loading was skipped to avoid an out-of-memory failure."
                return
            if not self.fashn_package_installed:
                self.reason_code = "FASHN_PACKAGE_NOT_INSTALLED"
                self.error = "The FASHN VTON Python package is not installed in this service environment."
                return
            from fashn_vton import TryOnPipeline

            self.pipeline = TryOnPipeline(weights_dir=str(MODEL_DIR))
            self.device = "cuda" if self.cuda_available else "cpu"
            self.reason_code = "MODEL_READY"
            self.error = ""
        except Exception as exc:  # Keep health available; do not expose internal paths or stack traces.
            self.pipeline = None
            self.device = "unavailable"
            self.reason_code = "MODEL_INITIALIZATION_FAILED"
            self.error = f"Model initialization failed ({type(exc).__name__}). Check model dependencies, weights, and available memory."

    def health(self) -> dict[str, object]:
        return {
            "status": "ready" if self.pipeline is not None else "unavailable",
            "model": "fashn-ai/fashn-vton-1.5",
            "model_loaded": self.pipeline is not None,
            "model_loading_enabled": self.model_loading_enabled,
            "cuda_available": self.cuda_available,
            "cuda_memory_bytes": self.cuda_memory_bytes,
            "torch_installed": self.torch_installed,
            "fashn_package_installed": self.fashn_package_installed,
            "weights_directory_present": self.weights_directory_present,
            "model_weights_present": self.model_weights_present,
            "reason_code": self.reason_code,
            "device": self.device,
            "message": self.error or "Local model is ready.",
        }


runtime = InferenceRuntime()


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Initialize once per service process; never fetch weights implicitly.
    runtime.load()
    yield
    runtime.pipeline = None


app = FastAPI(title="DailyMrt Local Virtual Try-On", version="1.0.0", lifespan=lifespan)


@app.middleware("http")
async def limit_request_body(request: Request, call_next):
    content_length = request.headers.get("content-length")
    if content_length and content_length.isdigit() and int(content_length) > 30 * 1024 * 1024:
        return JSONResponse(status_code=413, content={"detail": "Try-on request must be 30 MB or smaller."})
    return await call_next(request)


def _decode_image(encoded: str, mime_type: str, label: str) -> Image.Image:
    if mime_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=415, detail=f"{label} must be a JPEG, PNG, or WEBP image.")
    if len(encoded) > ((MAX_IMAGE_BYTES + 2) // 3) * 4:
        raise HTTPException(status_code=413, detail=f"{label} must be 10 MB or smaller.")
    try:
        raw = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(status_code=400, detail=f"{label} is not valid base64 image data.") from None
    if not raw or len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail=f"{label} must be non-empty and 10 MB or smaller.")
    try:
        with Image.open(io.BytesIO(raw)) as image:
            if image.width * image.height > MAX_IMAGE_PIXELS:
                raise HTTPException(status_code=413, detail=f"{label} exceeds the maximum pixel dimensions.")
            image.verify()
        image = Image.open(io.BytesIO(raw)).convert("RGB")
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(status_code=400, detail=f"{label} is not a valid supported image.") from None
    return image


def _run_inference(person: Image.Image, garment: Image.Image, category: str) -> bytes:
    if runtime.pipeline is None:
        raise RuntimeError("The local try-on model is unavailable.")
    result = runtime.pipeline(
        person_image=person,
        garment_image=garment,
        category=category,
    )
    images = getattr(result, "images", None)
    if not images:
        raise RuntimeError("The model returned no generated image.")
    output = io.BytesIO()
    images[0].convert("RGB").save(output, format="JPEG", quality=92, optimize=True)
    return output.getvalue()


def _authorize(provided_key: str | None) -> None:
    if not API_KEY:
        if os.getenv("NODE_ENV", "development").lower() == "production":
            raise HTTPException(status_code=503, detail="Inference service authentication is not configured.")
        return
    if not provided_key or not hmac.compare_digest(provided_key, API_KEY):
        raise HTTPException(status_code=401, detail="Invalid inference service credentials.")


@app.get("/health")
async def health() -> dict[str, object]:
    return runtime.health()


@app.post("/try-on")
async def try_on(payload: TryOnPayload, x_api_key: str | None = Header(default=None)) -> JSONResponse:
    _authorize(x_api_key)
    if runtime.pipeline is None:
        raise HTTPException(status_code=503, detail=runtime.health()["message"])
    person = _decode_image(payload.person_image, payload.person_mime_type, "Person photo")
    garment = _decode_image(payload.garment_image, payload.garment_mime_type, "Garment photo")
    try:
        result = await run_in_threadpool(_run_inference, person, garment, payload.category)
    except Exception as exc:
        # Do not log request content or return internal exception details.
        raise HTTPException(status_code=503, detail=f"Try-on inference failed ({type(exc).__name__}). Retry or check GPU memory.") from None
    if not result or len(result) > 20 * 1024 * 1024:
        raise HTTPException(status_code=503, detail="The model returned an empty or oversized result.")
    return JSONResponse({"image": base64.b64encode(result).decode("ascii"), "mime_type": "image/jpeg"})
