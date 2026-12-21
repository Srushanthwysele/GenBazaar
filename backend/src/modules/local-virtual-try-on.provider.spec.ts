import { ConfigService } from '@nestjs/config';
import { LocalVirtualTryOnProvider } from './local-virtual-try-on.provider';

describe('LocalVirtualTryOnProvider health checks', () => {
  const originalFetch = global.fetch;
  let get: jest.Mock;
  let provider: LocalVirtualTryOnProvider;

  beforeEach(() => {
    get = jest.fn((key: string, fallback = '') => ({
      VIRTUAL_TRYON_LOCAL_URL: 'http://127.0.0.1:8000',
      NODE_ENV: 'development',
    })[key] ?? fallback);
    provider = new LocalVirtualTryOnProvider({ get } as unknown as ConfigService);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('only enables generation when the exact model is loaded and ready', async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response(JSON.stringify({
      status: 'ready',
      model: 'fashn-ai/fashn-vton-1.5',
      model_loaded: true,
      device: 'cuda',
    }), { status: 200 })) as typeof fetch;

    await expect(provider.checkHealth()).resolves.toEqual({
      ready: true,
      serviceReachable: true,
      message: 'FASHN VTON is ready on CUDA.',
      device: 'cuda',
      reasonCode: 'MODEL_READY',
      checks: {
        torchInstalled: null,
        fashnPackageInstalled: null,
        weightsDirectoryPresent: null,
        modelWeightsPresent: null,
        modelLoadingEnabled: null,
        cudaAvailable: null,
        cudaMemoryBytes: null,
      },
    });
    expect(global.fetch).toHaveBeenCalledWith(
      new URL('http://127.0.0.1:8000/health'),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('rejects reachable service when weights are not loaded', async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response(JSON.stringify({
      status: 'unavailable',
      model: 'fashn-ai/fashn-vton-1.5',
      model_loaded: false,
      device: 'unavailable',
      reason_code: 'MODEL_WEIGHTS_NOT_FOUND',
      message: 'private machine path must not be forwarded',
    }), { status: 200 })) as typeof fetch;

    const result = await provider.checkHealth();
    expect(result.ready).toBe(false);
    expect(result.reasonCode).toBe('MODEL_WEIGHTS_NOT_FOUND');
    expect(result.message).toContain('checkpoint is missing');
    expect(result.message).not.toContain('private machine path');
  });

  it('rejects a service that reports a different model', async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response(JSON.stringify({
      status: 'ready',
      model: 'another-model',
      model_loaded: true,
      device: 'cuda',
    }), { status: 200 })) as typeof fetch;

    await expect(provider.checkHealth()).resolves.toMatchObject({ ready: false });
  });

  it('does not enable slow CPU-only inference', async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response(JSON.stringify({
      status: 'ready',
      model: 'fashn-ai/fashn-vton-1.5',
      model_loaded: true,
      device: 'cpu',
    }), { status: 200 })) as typeof fetch;

    await expect(provider.checkHealth()).resolves.toMatchObject({ ready: false, message: expect.stringContaining('CUDA-ready') });
  });

  it('reports an unconfigured service without making a network request', async () => {
    get.mockImplementation((key: string, fallback = '') => ({ NODE_ENV: 'development' })[key] ?? fallback);
    global.fetch = jest.fn() as typeof fetch;

    await expect(provider.checkHealth()).resolves.toMatchObject({ ready: false, device: null });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('does not probe non-HTTPS inference hosts in production', async () => {
    get.mockImplementation((key: string, fallback = '') => ({
      VIRTUAL_TRYON_LOCAL_URL: 'http://inference.internal',
      NODE_ENV: 'production',
    })[key] ?? fallback);
    global.fetch = jest.fn() as typeof fetch;

    await expect(provider.checkHealth()).resolves.toMatchObject({ ready: false, message: expect.stringContaining('HTTPS') });
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
