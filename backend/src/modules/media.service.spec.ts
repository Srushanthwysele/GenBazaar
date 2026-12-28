import { BadRequestException } from '@nestjs/common';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MediaService } from './media.service';

const userId = '00000000-0000-4000-8000-000000000001';
const validPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0y8AAAAASUVORK5CYII=',
  'base64',
);

describe('MediaService', () => {
  let service: MediaService;
  let storageDirectory: string;
  let previousStorageDirectory: string | undefined;

  beforeEach(async () => {
    previousStorageDirectory = process.env.PRODUCT_IMAGE_STORAGE_DIR;
    storageDirectory = await mkdtemp(join(tmpdir(), 'genbazaar-media-test-'));
    process.env.PRODUCT_IMAGE_STORAGE_DIR = storageDirectory;
    service = new MediaService();
  });

  afterEach(async () => {
    if (previousStorageDirectory === undefined) {
      delete process.env.PRODUCT_IMAGE_STORAGE_DIR;
    } else {
      process.env.PRODUCT_IMAGE_STORAGE_DIR = previousStorageDirectory;
    }
    await rm(storageDirectory, { recursive: true, force: true });
  });

  it('stores a valid PNG and serves the same bytes from its persistent URL', async () => {
    const [saved] = await service.saveProductImages(userId, [
      {
        buffer: validPng,
        mimetype: 'image/png',
        originalname: 'synthetic-product.png',
        size: validPng.length,
      },
    ]);

    expect(saved.url).toMatch(
      new RegExp(`^/media/products/${userId}/[0-9a-f-]{36}\\.png$`, 'i'),
    );
    const fileName = saved.url.split('/').pop()!;
    const image = await service.getProductImage(userId, fileName);
    const chunks: Buffer[] = [];
    for await (const chunk of image.stream as AsyncIterable<Buffer>) {
      chunks.push(chunk);
    }

    expect(image.mimeType).toBe('image/png');
    expect(Buffer.concat(chunks)).toEqual(validPng);
  });

  it('rejects MIME spoofing, invalid image bytes, and uploads over 5 MB', async () => {
    await expect(
      service.saveProductImages(userId, [
        {
          buffer: validPng,
          mimetype: 'image/jpeg',
          originalname: 'synthetic-product.jpg',
          size: validPng.length,
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.saveProductImages(userId, [
        {
          buffer: validPng,
          mimetype: 'image/png',
          originalname: 'spoofed-image.jpg',
          size: validPng.length,
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.saveProductImages(userId, [
        {
          buffer: Buffer.from('not-an-image'),
          mimetype: 'image/png',
          originalname: 'invalid.png',
          size: 12,
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.saveProductImages(userId, [
        {
          buffer: validPng,
          mimetype: 'image/png',
          originalname: 'wrong-size.png',
          size: validPng.length + 1,
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);

    const oversizedPng = Buffer.concat([
      validPng,
      Buffer.alloc(5 * 1024 * 1024 + 1 - validPng.length),
    ]);
    await expect(
      service.saveProductImages(userId, [
        {
          buffer: oversizedPng,
          mimetype: 'image/png',
          originalname: 'oversized.png',
          size: oversizedPng.length,
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
