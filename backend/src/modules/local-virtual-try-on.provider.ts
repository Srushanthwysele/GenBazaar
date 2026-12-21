import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type LocalTryOnInput = {
  personBuffer: Buffer;
  personMime: string;
  garmentUrl: string;
  category: 'tops' | 'bottoms' | 'one-pieces';
};

type LocalTryOnResponse = {
  image: string;
  mime_type: 'image/jpeg' | 'image/png' | 'image/webp';
};

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_RESULT_BYTES = 20 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 180_000;
const HEALTH_MESSAGES: Record<string, string> = {
  MODEL_LOADING_DISABLED: 'Model loading is disabled. Start FastAPI with VTON_LOAD_MODEL=true on a compatible CUDA host.',
  PYTORCH_NOT_INSTALLED: 'PyTorch is not installed in the inference service environment.',
  WEIGHTS_DIRECTORY_NOT_FOUND: 'The configured FASHN weights directory does not exist.',
  MODEL_WEIGHTS_NOT_FOUND: 'The FASHN model.safetensors checkpoint is missing from the configured weights directory.',
  CUDA_UNAVAILABLE: 'CUDA is unavailable. FASHN inference requires a compatible NVIDIA CUDA GPU.',
  INSUFFICIENT_VRAM: 'The inference GPU has less than the required 8 GB VRAM.',
  FASHN_PACKAGE_NOT_INSTALLED: 'The fashn_vton Python package is not installed in the inference service environment.',
  MODEL_INITIALIZATION_FAILED: 'FASHN model initialization failed. Check dependencies, checkpoint files and GPU memory.',
};

function imageMimeFromBytes(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

@Injectable()
export class LocalVirtualTryOnProvider {
  constructor(private readonly config: ConfigService) {}

  isConfigured() {
    return Boolean(this.config.get<string>('VIRTUAL_TRYON_LOCAL_URL', '').trim());
  }

  async checkHealth(): Promise<{
    ready: boolean;
    serviceReachable: boolean;
    message: string;
    device: string | null;
    reasonCode: string;
    checks?: Record<string, boolean | number | string | null>;
  }> {
    const baseUrl = this.config.get<string>('VIRTUAL_TRYON_LOCAL_URL', '').trim().replace(/\/+$/, '');
    if (!baseUrl) {
      return {
        ready: false,
        serviceReachable: false,
        message: 'VIRTUAL_TRYON_LOCAL_URL is empty. Configure the FastAPI host URL in backend/.env and restart NestJS.',
        device: null,
        reasonCode: 'LOCAL_URL_NOT_CONFIGURED',
      };
    }

    let healthUrl: URL;
    try {
      healthUrl = new URL(`${baseUrl}/health`);
    } catch {
      return { ready: false, serviceReachable: false, message: 'VIRTUAL_TRYON_LOCAL_URL is not a valid URL.', device: null, reasonCode: 'INVALID_LOCAL_URL' };
    }
    if (healthUrl.protocol !== 'https:' && !(this.config.get<string>('NODE_ENV') !== 'production' && ['localhost', '127.0.0.1'].includes(healthUrl.hostname))) {
      return { ready: false, serviceReachable: false, message: 'The FASHN inference service must use HTTPS outside local development.', device: null, reasonCode: 'HTTPS_REQUIRED' };
    }

    try {
      const response = await fetch(healthUrl, { signal: AbortSignal.timeout(4_000) });
      if (!response.ok) return { ready: false, serviceReachable: true, message: `The FASHN inference health endpoint returned HTTP ${response.status}.`, device: null, reasonCode: 'HEALTH_HTTP_ERROR' };
      const health = await response.json() as {
        status?: string;
        model?: string;
        model_loaded?: boolean;
        model_loading_enabled?: boolean;
        device?: string;
        reason_code?: string;
        torch_installed?: boolean;
        fashn_package_installed?: boolean;
        weights_directory_present?: boolean;
        model_weights_present?: boolean;
        cuda_available?: boolean | null;
        cuda_memory_bytes?: number;
      };
      const device = typeof health.device === 'string' ? health.device : null;
      const checks = {
        torchInstalled: health.torch_installed ?? null,
        fashnPackageInstalled: health.fashn_package_installed ?? null,
        weightsDirectoryPresent: health.weights_directory_present ?? null,
        modelWeightsPresent: health.model_weights_present ?? null,
        modelLoadingEnabled: health.model_loading_enabled ?? null,
        cudaAvailable: health.cuda_available ?? null,
        cudaMemoryBytes: health.cuda_memory_bytes ?? null,
      };
      if (health.status !== 'ready' || health.model !== 'fashn-ai/fashn-vton-1.5' || health.model_loaded !== true || device !== 'cuda') {
        const reasonCode = health.reason_code || 'MODEL_NOT_READY';
        return {
          ready: false,
          serviceReachable: true,
          message: HEALTH_MESSAGES[reasonCode] || 'A CUDA-ready FASHN VTON v1.5 model is required. Check the inference host, model weights and available GPU memory.',
          device,
          reasonCode,
          checks,
        };
      }
      return { ready: true, serviceReachable: true, message: `FASHN VTON is ready on ${device.toUpperCase()}.`, device, reasonCode: 'MODEL_READY', checks };
    } catch (error) {
      const message = error instanceof Error && error.name === 'TimeoutError'
        ? 'The FASHN inference health check timed out.'
        : `The FASHN inference service at ${healthUrl.origin} is unreachable. Start FastAPI and verify its /health endpoint.`;
      return { ready: false, serviceReachable: false, message, device: null, reasonCode: error instanceof Error && error.name === 'TimeoutError' ? 'HEALTH_TIMEOUT' : 'SERVICE_UNREACHABLE' };
    }
  }

  async assertReady() {
    const health = await this.checkHealth();
    if (!health.ready) throw new ServiceUnavailableException(health.message);
    return health;
  }

  async generate(input: LocalTryOnInput): Promise<string> {
    const baseUrl = this.config.get<string>('VIRTUAL_TRYON_LOCAL_URL', '').trim().replace(/\/+$/, '');
    if (!baseUrl) throw new ServiceUnavailableException('Local FASHN inference is not configured. Set VIRTUAL_TRYON_LOCAL_URL to a self-hosted GPU inference service.');

    let endpoint: URL;
    try {
      endpoint = new URL(`${baseUrl}/try-on`);
    } catch {
      throw new ServiceUnavailableException('The local FASHN inference URL is invalid.');
    }
    if (endpoint.protocol !== 'https:' && !(this.config.get<string>('NODE_ENV') !== 'production' && ['localhost', '127.0.0.1'].includes(endpoint.hostname))) {
      throw new ServiceUnavailableException('The FASHN inference service must use HTTPS outside local development.');
    }
    await this.assertReady();

    const garmentResponse = await fetch(input.garmentUrl, { signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (!garmentResponse?.ok) throw new ServiceUnavailableException('The selected garment image could not be loaded.');
    const declaredLength = Number(garmentResponse.headers.get('content-length') || 0);
    if (declaredLength > MAX_IMAGE_BYTES) throw new ServiceUnavailableException('The selected garment image is larger than 10 MB.');
    const garmentBuffer = Buffer.from(await garmentResponse.arrayBuffer());
    if (!garmentBuffer.length || garmentBuffer.length > MAX_IMAGE_BYTES) throw new ServiceUnavailableException('The selected garment image is empty or larger than 10 MB.');

    const apiKey = this.config.get<string>('VIRTUAL_TRYON_LOCAL_API_KEY', '').trim();
    if (this.config.get<string>('NODE_ENV') === 'production' && apiKey.length < 32) {
      throw new ServiceUnavailableException('A service-to-service API key of at least 32 characters is required for production local inference.');
    }
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) headers['X-API-Key'] = apiKey;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          person_image: input.personBuffer.toString('base64'),
          person_mime_type: input.personMime,
          garment_image: garmentBuffer.toString('base64'),
          garment_mime_type: garmentResponse.headers.get('content-type')?.split(';')[0] || 'image/jpeg',
          category: input.category,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') throw new ServiceUnavailableException('Local FASHN inference timed out. Check GPU availability and retry.');
      throw new ServiceUnavailableException('Could not reach the configured local FASHN inference service.');
    }
    if (!response.ok) {
      if (response.status === 503) throw new ServiceUnavailableException('Local FASHN model weights are not loaded or the inference GPU is unavailable.');
      throw new ServiceUnavailableException('Local FASHN inference failed. Check the inference service logs and retry.');
    }
    const resultLength = Number(response.headers.get('content-length') || 0);
    if (resultLength > 30 * 1024 * 1024) throw new ServiceUnavailableException('Local FASHN returned an oversized response.');

    let result: LocalTryOnResponse;
    try {
      result = await response.json() as LocalTryOnResponse;
    } catch {
      throw new ServiceUnavailableException('Local FASHN returned an invalid response.');
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(result.mime_type) || typeof result.image !== 'string') {
      throw new ServiceUnavailableException('Local FASHN returned an unsupported image result.');
    }
    const resultBuffer = Buffer.from(result.image, 'base64');
    if (!resultBuffer.length || resultBuffer.length > MAX_RESULT_BYTES || resultBuffer.toString('base64') !== result.image || imageMimeFromBytes(resultBuffer) !== result.mime_type) {
      throw new ServiceUnavailableException('Local FASHN returned an invalid or oversized image.');
    }
    return `data:${result.mime_type};base64,${result.image}`;
  }
}
