# DailyMrt local FASHN inference service

This FastAPI adapter is designed to run beside a **separate, CUDA-capable inference host**. It does not download model weights or contact paid image-generation APIs. The current development laptop (Intel UHD graphics, no CUDA device, 15.64 GB RAM) should not load this 972M-parameter model; the service refuses to load without CUDA by default.

## Model and license notes

FASHN VTON v1.5 is published under Apache-2.0. Its repository lists DWPose and YOLOX as Apache-2.0 components, while the FASHN Human Parser has a separate license that must be reviewed. Review the current upstream model, component, dependency, and commercial-use terms before deployment. Model parameters are approximately 2 GB; upstream documentation says inference needs about 8 GB VRAM and recommends a dedicated GPU. The model supports `tops`, `bottoms`, and `one-pieces`. Sarees, lehengas, kurtas/kurtis and other Indian garments are not represented as a verified supported category by this adapter; validate them separately before making support claims.

## Set up on the GPU host

1. Check GPU VRAM, free disk and the upstream license before downloading anything. Upstream model weights are about 2 GB, with additional pose/parser assets and Python/PyTorch dependencies. Reserve additional space; do not put weights in this repository.
2. Create and activate a dedicated Python virtual environment on the GPU host.
3. Install the matching CUDA-enabled PyTorch build for that host, then install this service's small API dependencies with `pip install -r requirements.txt`.
4. Clone the official `https://github.com/fashn-AI/fashn-vton-1.5` repository separately and install its package/dependencies as its upstream README specifies. Confirm the PyTorch CUDA build first; do not replace it with a CPU build.
5. Only after confirming disk and CUDA memory, run the upstream `scripts/download_weights.py --weights-dir <private-model-dir>` command. Keep those files outside the source tree.
6. Configure `FASHN_WEIGHTS_DIR`, `VTON_LOAD_MODEL=true`, `VTON_REQUIRE_CUDA=true`, `VTON_SERVICE_API_KEY` and `NODE_ENV=production` in the inference host's private environment. Use a unique random API key and HTTPS/reverse proxy on any non-loopback network.
7. Start the API with `uvicorn app:app --host 127.0.0.1 --port 8000` behind the host's private network/reverse proxy. Check `GET /health`; it must report `status: ready`, `model_loaded: true`, and `device: cuda` before enabling requests.

The API loads the pipeline once at process startup. It keeps image bytes in memory, returns a base64 JPEG response, validates image type/size/pixel count, and never writes user photos/results to disk. `/health` reports unavailable rather than generating a fake result when weights/CUDA are missing. The synchronous route may take a long time; set reverse-proxy timeouts accordingly.

## Connect the NestJS application

Set in the **backend** environment (never in a `VITE_` variable):

```env
VIRTUAL_TRYON_PROVIDER=local
VIRTUAL_TRYON_MODE=live
VIRTUAL_TRYON_LOCAL_URL=https://private-vton.example.internal
VIRTUAL_TRYON_LOCAL_API_KEY=<same-random-secret-as-the-inference-host>
```

For loopback-only development the URL may be `http://127.0.0.1:8000`. Configure `VIRTUAL_TRYON_ALLOWED_PRODUCT_HOSTS` for the actual HTTPS product-image host in production. Restart NestJS and verify `GET /api/v1/virtual-try-on/config` reports `mode: live`, `provider: local`, and `localInferenceConfigured: true`. If the service is not configured, the application stays in clearly labelled demo mode and does not present a generated image.

## Quick checks (no model download)

Install only the small service dependencies in an isolated venv, leave `VTON_LOAD_MODEL=false`, start Uvicorn, and check `GET /health`. It should say model unavailable. A `POST /try-on` request must return HTTP 503 until the licensed weights and compatible GPU have been explicitly configured. This is intentional and prevents a static image from being mistaken for AI output.

## Google Colab development notebook

Use `DailyMrt_FASHN_VTON_Colab.ipynb` for free GPU development. It installs FASHN VTON v1.5 into the Colab runtime, downloads weights into Colab storage, uploads person/garment test images, runs real inference, and optionally exposes a temporary FastAPI HTTPS tunnel.

This notebook was not executed on the local HP laptop because that machine has no CUDA GPU or model weights. It can only produce verified real-generation evidence when opened in Colab with a compatible GPU runtime and sufficient VRAM. Its quick tunnel is not production infrastructure.
