import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, VirtualTryOnStatus } from '@prisma/client';
import { isIP } from 'node:net';
import { PrismaService } from '../database/prisma.service';
import type { AuthUser } from './auth/auth-user.interface';
import type { CreateVirtualTryOnDto, UpdateVirtualTryOnSettingsDto } from './virtual-try-on.dto';
import { HuggingFaceTryOnProvider } from './virtual-try-on-huggingface.provider';
import { LocalVirtualTryOnProvider } from './local-virtual-try-on.provider';
import { EliteAccessService } from './elite-access.service';

type MemoryUpload = { buffer: Buffer; mimetype: string; originalname: string; size: number };
type TemporaryResult = { dataUri: string; expiresAt: number };
type ProviderStatus = { id: string; status: string; output?: string[]; error?: { name?: string; message?: string } | null };

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const RESULT_TTL_MS = 60 * 60 * 1000;
const PROVIDER_URL = 'https://api.fashn.ai';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class VirtualTryOnService implements OnModuleDestroy {
  private readonly temporaryResults = new Map<string, TemporaryResult>();
  private readonly resultExpiryTimers = new Map<string, NodeJS.Timeout>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly huggingFaceProvider: HuggingFaceTryOnProvider,
    private readonly localProvider: LocalVirtualTryOnProvider,
    private readonly eliteAccess: EliteAccessService,
  ) {}

  onModuleDestroy() {
    for (const timer of this.resultExpiryTimers.values()) clearTimeout(timer);
    this.resultExpiryTimers.clear();
    this.temporaryResults.clear();
  }

  private async ensureSettings() {
    return this.prisma.virtualTryOnSettings.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        enabled: this.config.get<string>('VIRTUAL_TRYON_ENABLED', 'true') !== 'false',
        dailyLimit: Number(this.config.get('VIRTUAL_TRYON_DAILY_LIMIT', 2)),
        dailySpendLimitCredits: Number(this.config.get('VIRTUAL_TRYON_DAILY_SPEND_LIMIT_CREDITS', 20)),
        monthlySpendLimitCredits: Number(this.config.get('VIRTUAL_TRYON_MONTHLY_SPEND_LIMIT_CREDITS', 200)),
        concurrencyLimit: Number(this.config.get('VIRTUAL_TRYON_CONCURRENCY_LIMIT', 2)),
        estimatedCostPerCredit: Number(this.config.get('VIRTUAL_TRYON_ESTIMATED_COST_PER_CREDIT', 0)),
      },
      update: {},
    });
  }

  private isEnabledByEnvironment() {
    return this.config.get<string>('VIRTUAL_TRYON_ENABLED', 'true') !== 'false';
  }

  private getMode(): 'demo' | 'live' {
    const provider = this.getProvider();
    if (provider === 'local') return this.localProvider.isConfigured() ? 'live' : 'demo';
    const credentials = provider === 'huggingface'
      ? this.config.get<string>('HF_TOKEN', '').trim()
      : this.config.get<string>('FASHN_API_KEY', '').trim();
    return this.config.get<string>('VIRTUAL_TRYON_MODE', 'demo').toLowerCase() === 'live' && credentials
      ? 'live'
      : 'demo';
  }

  private getProvider(): 'fashn' | 'huggingface' | 'local' {
    const provider = this.config.get<string>('VIRTUAL_TRYON_PROVIDER', 'local').toLowerCase();
    if (provider === 'huggingface') return 'huggingface';
    if (provider === 'local') return 'local';
    return 'fashn';
  }

  private detectImageMime(buffer: Buffer): string | null {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
    if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
    if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
    return null;
  }

  private validateUpload(file?: MemoryUpload) {
    if (!file?.buffer?.length) throw new BadRequestException('Choose a photo to continue.');
    if (file.size > MAX_PHOTO_BYTES) throw new BadRequestException('Photo must be 10 MB or smaller.');
    const detected = this.detectImageMime(file.buffer);
    if (!detected || detected !== file.mimetype) throw new BadRequestException('The uploaded file is not a valid JPG, PNG or WEBP image.');
    return detected;
  }

  private assertCustomer(user: AuthUser) {
    if (user.role !== 'customer') throw new ForbiddenException('Customer access is required.');
    if (user.status && user.status !== 'active') throw new ForbiddenException('This account is not active.');
  }

  private assertAdmin(user: AuthUser) {
    if (user.role !== 'admin' || user.status === 'inactive') throw new ForbiddenException('Administrator access is required.');
    if (!['super_admin', 'operations_admin'].includes(user.adminRole || '')) throw new ForbiddenException('Your administrator role cannot manage Virtual Try-On.');
  }

  private assertProductImageUrl(imageUrl: string) {
    let parsed: URL;
    try {
      parsed = new URL(imageUrl);
    } catch {
      throw new BadRequestException('A valid product image URL is required.');
    }
    const hostname = parsed.hostname.toLowerCase();
    const ipAddress = hostname.replace(/^\[|\]$/g, '');
    if (
      (parsed.protocol !== 'https:' && !(this.config.get<string>('NODE_ENV') !== 'production' && ['localhost', '127.0.0.1'].includes(hostname))) ||
      parsed.username ||
      parsed.password ||
      (parsed.protocol === 'https:' && (hostname === 'localhost' || hostname === '127.0.0.1')) ||
      hostname.endsWith('.local') ||
      (isIP(ipAddress) && !['localhost', '127.0.0.1'].includes(hostname))
    ) {
      throw new BadRequestException('Live Virtual Try-On requires an approved HTTPS product image or a permitted local development image.');
    }
    const allowedHosts = this.config
      .get<string>('VIRTUAL_TRYON_ALLOWED_PRODUCT_HOSTS', '')
      .split(',')
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean);
    if (parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(hostname)) return parsed.toString();
    if (!allowedHosts.length || !allowedHosts.includes(hostname)) {
      throw new BadRequestException('This product image host is not enabled for live try-on.');
    }
    return parsed.toString();
  }

  private async resolveLiveProduct(dto: CreateVirtualTryOnDto, userId: string) {
    if (!UUID_PATTERN.test(dto.productId)) {
      throw new BadRequestException('Live Virtual Try-On requires an approved product from the marketplace catalog.');
    }

    const product = await this.prisma.product.findFirst({
      where: { id: dto.productId, status: 'APPROVED' },
      include: {
        category: { include: { parent: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 1 },
      },
    });
    if (!product) throw new NotFoundException('The approved catalog product was not found.');
    await this.eliteAccess.assertPublicProductAccess(
      userId,
      product.sellerMetadata,
    );

    const categoryText = [
      product.category.slug,
      product.category.name,
      product.category.parent?.slug,
      product.category.parent?.name,
    ].filter(Boolean).join(' ');
    const categoryMatches = dto.productCategory === 'fashion-women'
      ? /\b(women|woman|ladies|female)\b/i.test(categoryText)
      : /\b(men|man|mens|male)\b/i.test(categoryText);
    if (!categoryMatches) {
      throw new BadRequestException('This product is not in the selected supported fashion category.');
    }

    const imageUrl = product.images[0]?.url;
    if (!imageUrl) throw new BadRequestException('This product does not have a try-on-ready garment image.');
    return {
      id: product.id,
      name: product.name,
      category: dto.productCategory,
      imageUrl: this.assertProductImageUrl(imageUrl),
    };
  }

  async getPublicConfig() {
    try {
      const settings = await this.ensureSettings();
      const provider = this.getProvider();
      const mode = this.getMode();
      const localHealth = provider === 'local'
        ? await this.localProvider.checkHealth()
        : null;
      const localInferenceReady = localHealth?.ready || false;
      const localModeEnabled = provider !== 'local' || (mode === 'live' && localInferenceReady);
      return {
        enabled: settings.enabled && this.isEnabledByEnvironment() && localModeEnabled,
        mode: provider === 'local' && !localModeEnabled ? 'demo' : mode,
        provider,
        dailyLimit: settings.dailyLimit,
        localInferenceConfigured: this.localProvider.isConfigured(),
        ...(localHealth ? {
          localServiceReachable: localHealth.serviceReachable,
          localInferenceReasonCode: localHealth.reasonCode,
          localInferenceChecks: localHealth.checks || null,
        } : {}),
        localInferenceReady,
        ...(localHealth && !localHealth.ready ? { unavailableReason: localHealth.message } : {}),
        ...(localHealth?.ready ? { inferenceDevice: localHealth.device } : {}),
      };
    } catch {
      const provider = this.getProvider();
      const localHealth = provider === 'local' ? await this.localProvider.checkHealth() : null;
      return {
        enabled: false,
        mode: 'demo',
        provider,
        dailyLimit: Number(this.config.get('VIRTUAL_TRYON_DAILY_LIMIT', 2)),
        localInferenceConfigured: this.localProvider.isConfigured(),
        ...(localHealth ? {
          localServiceReachable: localHealth.serviceReachable,
          localInferenceReasonCode: localHealth.reasonCode,
          localInferenceChecks: localHealth.checks || null,
        } : {}),
        localInferenceReady: localHealth?.ready || false,
        ...(localHealth && !localHealth.ready ? { unavailableReason: localHealth.message } : {}),
        settingsUnavailableReason: 'Virtual Try-On settings could not be loaded. Check the database connection and migration.',
      };
    }
  }

  async createRequest(user: AuthUser, dto: CreateVirtualTryOnDto, file?: MemoryUpload, parentRequestId?: string) {
    this.assertCustomer(user);
    const mime = this.validateUpload(file);
    if (!dto.consent || !dto.adultConfirmed) throw new BadRequestException('Confirm photo consent and age before generating a look.');
    const settings = await this.ensureSettings();
    if (!settings.enabled || !this.isEnabledByEnvironment()) throw new ServiceUnavailableException('Virtual Try-On is currently unavailable.');
    const mode = this.getMode();
    const provider = this.getProvider();
    const garmentCategory = dto.garmentCategory;
    if (provider === 'local') {
      if (!garmentCategory) throw new BadRequestException('Select a supported garment category for local inference.');
      if (mode !== 'live') throw new ServiceUnavailableException('Real Virtual Try-On is disabled. Configure local inference and set VIRTUAL_TRYON_MODE=live.');
      await this.localProvider.assertReady();
    }
    const apiKey = this.config.get<string>('FASHN_API_KEY', '').trim();
    const selectedProduct = UUID_PATTERN.test(dto.productId)
      ? await this.resolveLiveProduct(dto, user.id)
      : mode === 'live'
        ? ((provider === 'huggingface' || provider === 'local') && this.config.get<string>('NODE_ENV') !== 'production'
        ? {
          id: dto.productId,
          name: dto.productName,
          category: dto.productCategory,
          imageUrl: this.assertProductImageUrl(dto.productImageUrl),
        }
        : await this.resolveLiveProduct(dto, user.id))
        : {
          id: dto.productId,
          name: dto.productName,
          category: dto.productCategory,
          imageUrl: dto.productImageUrl,
        };

    if (dto.idempotencyKey) {
      const existing = await this.prisma.virtualTryOnRequest.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
      if (existing) {
        if (existing.customerId !== user.id) throw new ConflictException('This request key is already in use.');
        if (existing.productId !== selectedProduct.id) throw new ConflictException('This request key was already used for another product.');
        return this.publicRequest(existing);
      }
    }

    const now = new Date();
    const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const initialStatus = mode === 'live' ? VirtualTryOnStatus.QUEUED : VirtualTryOnStatus.COMPLETED;
    let request;
    try {
      request = await this.prisma.$transaction(async (tx) => {
        const [dailySuccesses, customerActiveJobs, activeJobs, dailyCredits, monthlyCredits, activeLiveJobs] = await Promise.all([
          tx.virtualTryOnRequest.count({ where: { customerId: user.id, status: VirtualTryOnStatus.COMPLETED, createdAt: { gte: dayStart } } }),
          tx.virtualTryOnRequest.count({
            where: {
              customerId: user.id,
              status: { in: [VirtualTryOnStatus.QUEUED, VirtualTryOnStatus.PROCESSING] },
              createdAt: { gte: dayStart },
            },
          }),
          tx.virtualTryOnRequest.count({ where: { status: { in: [VirtualTryOnStatus.QUEUED, VirtualTryOnStatus.PROCESSING] } } }),
          tx.virtualTryOnRequest.aggregate({ where: { status: VirtualTryOnStatus.COMPLETED, isDemo: false, createdAt: { gte: dayStart } }, _sum: { creditsConsumed: true } }),
          tx.virtualTryOnRequest.aggregate({ where: { status: VirtualTryOnStatus.COMPLETED, isDemo: false, createdAt: { gte: monthStart } }, _sum: { creditsConsumed: true } }),
          tx.virtualTryOnRequest.count({
            where: {
              isDemo: false,
              status: { in: [VirtualTryOnStatus.QUEUED, VirtualTryOnStatus.PROCESSING] },
            },
          }),
        ]);
        if (dailySuccesses + customerActiveJobs >= settings.dailyLimit) throw new ConflictException(`Daily virtual try-on limit reached (${settings.dailyLimit}).`);
        if (activeJobs >= settings.concurrencyLimit) throw new ConflictException('Virtual Try-On is busy. Please try again shortly.');
        if (mode === 'live' && (dailyCredits._sum.creditsConsumed || 0) + activeLiveJobs >= settings.dailySpendLimitCredits) throw new ConflictException('The daily Virtual Try-On credit limit has been reached.');
        if (mode === 'live' && (monthlyCredits._sum.creditsConsumed || 0) + activeLiveJobs >= settings.monthlySpendLimitCredits) throw new ConflictException('The monthly Virtual Try-On credit limit has been reached.');
        if (parentRequestId) {
          const parent = await tx.virtualTryOnRequest.findFirst({ where: { id: parentRequestId, customerId: user.id } });
          if (!parent) throw new NotFoundException('The previous try-on request was not found.');
        }
        return tx.virtualTryOnRequest.create({
          data: {
            customerId: user.id,
            productId: selectedProduct.id,
            productName: selectedProduct.name,
            productCategory: selectedProduct.category,
            status: initialStatus,
            isDemo: mode !== 'live',
            idempotencyKey: dto.idempotencyKey,
            parentRequestId,
            consentAt: now,
            creditsConsumed: 0,
            estimatedCost: 0,
            ...(mode === 'demo' ? { resultExpiresAt: new Date(now.getTime() + RESULT_TTL_MS) } : {}),
          },
        });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && dto.idempotencyKey) {
        const existing = await this.prisma.virtualTryOnRequest.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
        if (existing?.customerId === user.id) return this.publicRequest(existing);
      }
      throw error;
    }

    if (mode === 'live') {
      try {
        if (provider === 'local') {
          const resultDataUri = await this.localProvider.generate({
            personBuffer: file!.buffer,
            personMime: mime,
            garmentUrl: selectedProduct.imageUrl,
            category: garmentCategory!,
          });
          this.cacheResult(request.id, resultDataUri);
          request = await this.prisma.virtualTryOnRequest.update({
            where: { id: request.id },
            data: {
              status: VirtualTryOnStatus.COMPLETED,
              creditsConsumed: 0,
              estimatedCost: 0,
              resultExpiresAt: new Date(Date.now() + RESULT_TTL_MS),
            },
          });
        } else if (provider === 'huggingface') {
          let garmentBuffer: Buffer | undefined;
          let garmentMime: string | undefined;
          try {
            const garmentResponse = await fetch(selectedProduct.imageUrl, { signal: AbortSignal.timeout(30_000) });
            if (!garmentResponse.ok) throw new Error(`Garment image download failed (${garmentResponse.status}).`);
            garmentBuffer = Buffer.from(await garmentResponse.arrayBuffer());
            garmentMime = garmentResponse.headers.get('content-type') || undefined;
          } catch {
            throw new Error('The garment image could not be securely loaded.');
          }
          const result = await this.huggingFaceProvider.generate({
            personBuffer: file!.buffer,
            personMime: mime,
            garmentUrl: selectedProduct.imageUrl,
            garmentBuffer,
            garmentMime,
            productName: selectedProduct.name,
            productCategory: selectedProduct.category,
          });
          this.cacheResult(request.id, result.dataUri);
          request = await this.prisma.virtualTryOnRequest.update({
            where: { id: request.id },
            data: {
              status: VirtualTryOnStatus.COMPLETED,
              providerPredictionId: result.providerPredictionId,
              creditsConsumed: 1,
              estimatedCost: 0,
              resultExpiresAt: new Date(Date.now() + RESULT_TTL_MS),
            },
          });
        } else {
        const imageData = `data:${mime};base64,${file!.buffer.toString('base64')}`;
        const response = await fetch(`${PROVIDER_URL}/v1/run`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model_name: 'tryon-max',
            inputs: {
              model_image: imageData,
              product_image: selectedProduct.imageUrl,
              prompt: 'Keep the person’s face, skin tone, body proportions, pose, and background unchanged. Apply only the selected garment while preserving its colour, fabric pattern, embroidery, and construction.',
              generation_mode: 'fast',
              resolution: '1k',
              num_images: 1,
              output_format: 'jpeg',
              return_base64: true,
            },
          }),
          signal: AbortSignal.timeout(20_000),
        });
        const payload = await response.json() as { id?: string; error?: { message?: string }; message?: string };
        if (!response.ok || !payload.id) throw new Error(payload.error?.message || payload.message || `FASHN request failed (${response.status}).`);
        request = await this.prisma.virtualTryOnRequest.update({ where: { id: request.id }, data: { providerPredictionId: payload.id } });
        }
      } catch (error) {
        request = await this.prisma.virtualTryOnRequest.update({ where: { id: request.id }, data: { status: VirtualTryOnStatus.FAILED, errorCode: 'PROVIDER_START_FAILED' } });
        if (error instanceof Error && error.name === 'TimeoutError') throw new ServiceUnavailableException('The provider took too long to accept the request. Please retry.');
        if (error instanceof ServiceUnavailableException) throw error;
        throw new ServiceUnavailableException('The try-on provider could not start this request. Please retry later.');
      }
    }
    return this.publicRequest(request);
  }

  private async getOwnedRequest(user: AuthUser, requestId: string) {
    const request = await this.prisma.virtualTryOnRequest.findFirst({ where: { id: requestId, customerId: user.id } });
    if (!request) throw new NotFoundException('Virtual Try-On request not found.');
    return request;
  }

  private async pollProvider(request: { id: string; providerPredictionId: string | null; isDemo: boolean; status: VirtualTryOnStatus }) {
    if (
      request.isDemo ||
      !request.providerPredictionId ||
      request.status === VirtualTryOnStatus.COMPLETED ||
      request.status === VirtualTryOnStatus.FAILED ||
      request.status === VirtualTryOnStatus.DELETED
    ) return;
    const apiKey = this.config.get<string>('FASHN_API_KEY', '').trim();
    if (!apiKey) throw new ServiceUnavailableException('Live try-on provider credentials are not configured.');
    let response: Response;
    let payload: ProviderStatus;
    try {
      response = await fetch(`${PROVIDER_URL}/v1/status/${encodeURIComponent(request.providerPredictionId)}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(12_000),
      });
      payload = await response.json() as ProviderStatus;
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new ServiceUnavailableException('Timed out while checking the try-on provider. Try again shortly.');
      }
      throw new ServiceUnavailableException('Could not reach the try-on provider. Try again shortly.');
    }
    if (!response.ok) throw new ServiceUnavailableException('Could not refresh the provider status. Try again shortly.');
    const statusMap: Record<string, VirtualTryOnStatus> = {
      starting: VirtualTryOnStatus.QUEUED,
      in_queue: VirtualTryOnStatus.QUEUED,
      processing: VirtualTryOnStatus.PROCESSING,
      completed: VirtualTryOnStatus.COMPLETED,
      failed: VirtualTryOnStatus.FAILED,
    };
    const next = statusMap[payload.status];
    if (!next) return;
    const updates: Prisma.VirtualTryOnRequestUpdateInput = { status: next };
    if (next === VirtualTryOnStatus.COMPLETED) {
      const settings = await this.ensureSettings();
      const creditsHeader = response.headers.get('x-fashn-credits-used');
      const reportedCredits = creditsHeader === null ? Number.NaN : Number(creditsHeader);
      updates.creditsConsumed = Number.isSafeInteger(reportedCredits) && reportedCredits >= 0 ? reportedCredits : 1;
      updates.estimatedCost = settings.estimatedCostPerCredit;
      const output = payload.output?.[0];
      if (!output?.startsWith('data:image/')) {
        updates.status = VirtualTryOnStatus.FAILED;
        updates.errorCode = 'RESULT_UNAVAILABLE';
      } else if (output.length > 20 * 1024 * 1024) {
        updates.status = VirtualTryOnStatus.FAILED;
        updates.errorCode = 'RESULT_TOO_LARGE';
      } else {
        updates.resultExpiresAt = new Date(Date.now() + RESULT_TTL_MS);
        this.cacheResult(request.id, output);
      }
    }
    if (next === VirtualTryOnStatus.FAILED) updates.errorCode = payload.error?.name || 'PROVIDER_GENERATION_FAILED';
    await this.prisma.virtualTryOnRequest.update({ where: { id: request.id }, data: updates });
  }

  private cacheResult(requestId: string, dataUri: string) {
    const expiresAt = Date.now() + RESULT_TTL_MS;
    this.temporaryResults.set(requestId, { dataUri, expiresAt });
    const oldTimer = this.resultExpiryTimers.get(requestId);
    if (oldTimer) clearTimeout(oldTimer);
    const timer = setTimeout(() => {
      this.temporaryResults.delete(requestId);
      this.resultExpiryTimers.delete(requestId);
    }, RESULT_TTL_MS);
    timer.unref?.();
    this.resultExpiryTimers.set(requestId, timer);
  }

  private publicRequest(request: { id: string; status: VirtualTryOnStatus; productId: string; productName: string; productCategory: string; isDemo: boolean; creditsConsumed: number; estimatedCost: Prisma.Decimal; createdAt: Date; resultExpiresAt: Date | null; errorCode: string | null }) {
    return {
      id: request.id,
      status: request.status.toLowerCase(),
      productId: request.productId,
      productName: request.productName,
      productCategory: request.productCategory,
      isDemo: request.isDemo,
      creditsConsumed: request.creditsConsumed,
      estimatedCost: Number(request.estimatedCost),
      createdAt: request.createdAt.toISOString(),
      resultExpiresAt: request.resultExpiresAt?.toISOString() || null,
      errorCode: request.errorCode,
    };
  }

  async getStatus(user: AuthUser, requestId: string) {
    this.assertCustomer(user);
    let request = await this.getOwnedRequest(user, requestId);
    await this.pollProvider(request);
    request = await this.getOwnedRequest(user, requestId);
    return this.publicRequest(request);
  }

  async getResult(user: AuthUser, requestId: string) {
    this.assertCustomer(user);
    let request = await this.getOwnedRequest(user, requestId);
    await this.pollProvider(request);
    request = await this.getOwnedRequest(user, requestId);
    if (request.status !== VirtualTryOnStatus.COMPLETED) throw new ConflictException('Your try-on result is not ready yet.');
    if (request.sourcePhotoDeletedAt) throw new NotFoundException('The source photo was deleted for this request.');
    if (request.isDemo) return { isDemo: true, resultData: null, expiresAt: request.resultExpiresAt?.toISOString() || null };
    const cached = this.temporaryResults.get(request.id);
    if (!cached || cached.expiresAt <= Date.now()) {
      this.temporaryResults.delete(request.id);
      throw new NotFoundException('The temporary result expired. You can start a new try-on.');
    }
    return { isDemo: false, resultData: cached.dataUri, expiresAt: new Date(cached.expiresAt).toISOString() };
  }

  async deleteCustomerPhoto(user: AuthUser, requestId: string) {
    this.assertCustomer(user);
    const request = await this.getOwnedRequest(user, requestId);
    this.temporaryResults.delete(request.id);
    const timer = this.resultExpiryTimers.get(request.id);
    if (timer) clearTimeout(timer);
    this.resultExpiryTimers.delete(request.id);
    await this.prisma.virtualTryOnRequest.update({ where: { id: request.id }, data: { sourcePhotoDeletedAt: new Date(), resultExpiresAt: null } });
    return { deleted: true, note: 'Source photos are not persisted by GenBazaar. Temporary result bytes were removed from this server.' };
  }

  async setFeedback(user: AuthUser, requestId: string, feedback: string) {
    this.assertCustomer(user);
    if (!['love', 'like', 'neutral', 'dislike'].includes(feedback)) throw new BadRequestException('Choose a supported feedback reaction.');
    const request = await this.getOwnedRequest(user, requestId);
    await this.prisma.virtualTryOnRequest.update({ where: { id: request.id }, data: { feedback } });
    return { saved: true };
  }

  async getAdminSettings(user: AuthUser) {
    this.assertAdmin(user);
    const settings = await this.ensureSettings();
    return {
      ...settings,
      estimatedCostPerCredit: Number(settings.estimatedCostPerCredit),
      mode: this.getMode(),
      enabled: settings.enabled && this.isEnabledByEnvironment(),
      environmentOverride: !this.isEnabledByEnvironment(),
      apiKeyConfigured: Boolean(this.config.get<string>('FASHN_API_KEY', '').trim()),
      provider: this.getProvider(),
      huggingFaceConfigured: Boolean(this.config.get<string>('HF_TOKEN', '').trim()),
      localInferenceConfigured: this.localProvider.isConfigured(),
    };
  }

  async updateSettings(user: AuthUser, updates: UpdateVirtualTryOnSettingsDto) {
    this.assertAdmin(user);
    await this.ensureSettings();
    const settings = await this.prisma.virtualTryOnSettings.update({ where: { id: 'global' }, data: updates });
    return {
      ...settings,
      enabled: settings.enabled && this.isEnabledByEnvironment(),
      estimatedCostPerCredit: Number(settings.estimatedCostPerCredit),
      mode: this.getMode(),
      environmentOverride: !this.isEnabledByEnvironment(),
      apiKeyConfigured: Boolean(this.config.get<string>('FASHN_API_KEY', '').trim()),
      provider: this.getProvider(),
      huggingFaceConfigured: Boolean(this.config.get<string>('HF_TOKEN', '').trim()),
    };
  }

  async getAnalytics(user: AuthUser) {
    this.assertAdmin(user);
    const now = new Date();
    const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const [total, byStatus, allUsage, dailyUsage, monthlyUsage, popularProducts, settings, completed] = await Promise.all([
      this.prisma.virtualTryOnRequest.count(),
      this.prisma.virtualTryOnRequest.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.virtualTryOnRequest.aggregate({ _sum: { creditsConsumed: true, estimatedCost: true } }),
      this.prisma.virtualTryOnRequest.aggregate({ where: { createdAt: { gte: dayStart } }, _sum: { creditsConsumed: true, estimatedCost: true }, _count: { _all: true } }),
      this.prisma.virtualTryOnRequest.aggregate({ where: { createdAt: { gte: monthStart } }, _sum: { creditsConsumed: true, estimatedCost: true }, _count: { _all: true } }),
      this.prisma.virtualTryOnRequest.groupBy({ by: ['productId', 'productName'], _count: { _all: true }, orderBy: { _count: { id: 'desc' } }, take: 10 }),
      this.ensureSettings(),
      this.prisma.virtualTryOnRequest.findMany({ where: { status: VirtualTryOnStatus.COMPLETED, isDemo: false }, select: { customerId: true, productId: true, createdAt: true } }),
    ]);
    const completedByStatus = Object.fromEntries(byStatus.map((row) => [row.status.toLowerCase(), row._count._all]));
    let conversions = 0;
    if (completed.length) {
      const earliestTryOn = completed.reduce(
        (earliest, request) => request.createdAt < earliest ? request.createdAt : earliest,
        completed[0].createdAt,
      );
      const [customerIds, productIds] = [
        [...new Set(completed.map((request) => request.customerId))],
        [...new Set(completed.map((request) => request.productId))],
      ];
      const orderItems = await this.prisma.orderItem.findMany({
        where: {
          productId: { in: productIds },
          order: {
            createdAt: { gte: earliestTryOn },
            customer: { userId: { in: customerIds } },
          },
        },
        select: {
          productId: true,
          order: { select: { createdAt: true, customer: { select: { userId: true } } } },
        },
      });
      conversions = completed.filter((request) => orderItems.some((item) =>
        item.productId === request.productId &&
        item.order.customer.userId === request.customerId &&
        item.order.createdAt >= request.createdAt,
      )).length;
    }
    return {
      totalRequests: total,
      statuses: completedByStatus,
      successfulGenerations: completedByStatus.completed || 0,
      failedGenerations: completedByStatus.failed || 0,
      creditsConsumed: allUsage._sum.creditsConsumed || 0,
      estimatedExpenditure: Number(allUsage._sum.estimatedCost || 0),
      daily: { requests: dailyUsage._count._all, credits: dailyUsage._sum.creditsConsumed || 0, estimatedExpenditure: Number(dailyUsage._sum.estimatedCost || 0) },
      monthly: { requests: monthlyUsage._count._all, credits: monthlyUsage._sum.creditsConsumed || 0, estimatedExpenditure: Number(monthlyUsage._sum.estimatedCost || 0) },
      popularProducts: popularProducts.map((item) => ({ productId: item.productId, productName: item.productName, requests: item._count._all })),
      conversion: { successfulRequests: completed.length, purchases: conversions, rate: completed.length ? conversions / completed.length : 0 },
      settings: {
        ...settings,
        enabled: settings.enabled && this.isEnabledByEnvironment(),
        estimatedCostPerCredit: Number(settings.estimatedCostPerCredit),
        mode: this.getMode(),
        environmentOverride: !this.isEnabledByEnvironment(),
        apiKeyConfigured: Boolean(this.config.get<string>('FASHN_API_KEY', '').trim()),
      },
    };
  }
}
