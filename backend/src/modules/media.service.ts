import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, join, resolve } from 'node:path';

export type ProductImageUpload = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

const IMAGE_TYPES = {
  jpeg: {
    extension: 'jpg',
    extensions: ['.jpg', '.jpeg'],
    mimeType: 'image/jpeg',
  },
  png: { extension: 'png', extensions: ['.png'], mimeType: 'image/png' },
  webp: { extension: 'webp', extensions: ['.webp'], mimeType: 'image/webp' },
} as const;

type ProductImageType = (typeof IMAGE_TYPES)[keyof typeof IMAGE_TYPES];

function detectProductImageType(
  file: ProductImageUpload,
): ProductImageType | null {
  const buffer = file.buffer;
  if (!buffer?.length) return null;
  if (
    file.mimetype === IMAGE_TYPES.jpeg.mimeType &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return IMAGE_TYPES.jpeg;
  }
  if (
    file.mimetype === IMAGE_TYPES.png.mimeType &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return IMAGE_TYPES.png;
  }
  if (
    file.mimetype === IMAGE_TYPES.webp.mimeType &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return IMAGE_TYPES.webp;
  }
  return null;
}

@Injectable()
export class MediaService {
  private readonly storageDirectory = resolve(
    process.env.PRODUCT_IMAGE_STORAGE_DIR ||
      join(process.cwd(), 'public', 'product-images'),
  );

  async saveProductImages(userId: string, files: ProductImageUpload[]) {
    const validated = files.map((file) => {
      const type = detectProductImageType(file);
      const fileExtension = extname(file.originalname).toLowerCase();
      if (
        !type ||
        !type.extensions.some((extension) => extension === fileExtension) ||
        file.size !== file.buffer.length ||
        file.buffer.length > 5 * 1024 * 1024 ||
        file.size > 5 * 1024 * 1024
      ) {
        throw new BadRequestException(
          'Each upload must be a valid JPG, PNG or WEBP image with a matching file extension under 5 MB.',
        );
      }
      return { file, type };
    });

    const sellerDirectory = join(this.storageDirectory, userId);
    await mkdir(sellerDirectory, { recursive: true, mode: 0o755 });
    const saved: Array<{ path: string; url: string }> = [];
    try {
      for (const { file, type } of validated) {
        const fileName = `${randomUUID()}.${type.extension}`;
        const path = join(sellerDirectory, fileName);
        await writeFile(path, file.buffer, { mode: 0o644, flag: 'wx' });
        saved.push({
          path,
          url: `/media/products/${userId}/${fileName}`,
        });
      }
    } catch (error) {
      const { unlink } = await import('node:fs/promises');
      await Promise.all(saved.map(({ path }) => unlink(path)));
      throw error;
    }
    return saved.map(({ url }) => ({ url }));
  }

  async getProductImage(sellerId: string, fileName: string) {
    const match = /^([0-9a-f-]{36})\.(jpg|png|webp)$/i.exec(fileName);
    if (!match) throw new NotFoundException('Product image was not found.');
    const path = join(this.storageDirectory, sellerId, fileName);
    try {
      await access(path);
    } catch {
      throw new NotFoundException('Product image was not found.');
    }
    const mimeType =
      match[2].toLowerCase() === 'jpg'
        ? IMAGE_TYPES.jpeg.mimeType
        : match[2].toLowerCase() === 'png'
          ? IMAGE_TYPES.png.mimeType
          : IMAGE_TYPES.webp.mimeType;
    return { stream: createReadStream(path), mimeType };
  }
}
