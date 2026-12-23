import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { access, mkdir, unlink, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import {
  basename,
  extname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from 'node:path';

export type VerificationDocumentUpload = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

const DOCUMENT_TYPES = {
  'application/pdf': {
    extension: '.pdf',
    acceptedExtensions: ['.pdf'],
    signature: Buffer.from('%PDF-'),
  },
  'image/jpeg': {
    extension: '.jpg',
    acceptedExtensions: ['.jpg', '.jpeg'],
    signature: Buffer.from([0xff, 0xd8, 0xff]),
  },
  'image/png': {
    extension: '.png',
    acceptedExtensions: ['.png'],
    signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
} as const;

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const STORAGE_KEY_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(pdf|jpg|png)$/i;

@Injectable()
export class VerificationDocumentStorageService {
  private readonly storageDirectory = resolve(
    process.env.SELLER_DOCUMENT_STORAGE_DIR ||
      join(process.cwd(), 'private', 'seller-documents'),
  );

  async save(file: VerificationDocumentUpload) {
    const type = DOCUMENT_TYPES[file.mimetype as keyof typeof DOCUMENT_TYPES];
    const extension = extname(
      file.originalname.replace(/\\/g, '/'),
    ).toLowerCase();
    if (
      !type ||
      !file.buffer?.length ||
      file.buffer.length > MAX_FILE_SIZE ||
      file.size !== file.buffer.length ||
      file.size > MAX_FILE_SIZE ||
      !type.acceptedExtensions.some((candidate) => candidate === extension) ||
      !file.buffer.subarray(0, type.signature.length).equals(type.signature)
    ) {
      throw new BadRequestException(
        'Upload a matching PDF, JPG or PNG file under 5 MB.',
      );
    }

    const publicDirectory = resolve(process.cwd(), 'public');
    const pathFromPublic = relative(publicDirectory, this.storageDirectory);
    if (
      pathFromPublic === '' ||
      (!isAbsolute(pathFromPublic) &&
        pathFromPublic !== '..' &&
        !pathFromPublic.startsWith(`..${sep}`))
    ) {
      throw new Error(
        'SELLER_DOCUMENT_STORAGE_DIR must be outside the public directory.',
      );
    }

    const safeOriginalFilename = Array.from(
      basename(file.originalname.replace(/\\/g, '/')),
    )
      .filter((character) => {
        const code = character.charCodeAt(0);
        return code >= 32 && code !== 127;
      })
      .join('')
      .trim()
      .slice(0, 255);
    if (!safeOriginalFilename) {
      throw new BadRequestException('The uploaded filename is invalid.');
    }

    await mkdir(this.storageDirectory, { recursive: true, mode: 0o700 });
    const storageKey = `${randomUUID()}${type.extension}`;
    await writeFile(join(this.storageDirectory, storageKey), file.buffer, {
      mode: 0o600,
      flag: 'wx',
    });

    return {
      storageKey,
      originalFilename: safeOriginalFilename,
      mimeType: file.mimetype,
      fileSize: file.buffer.length,
    };
  }

  async getPath(storageKey: string): Promise<string> {
    if (!STORAGE_KEY_PATTERN.test(storageKey)) {
      throw new NotFoundException('Verification document was not found.');
    }
    const path = resolve(this.storageDirectory, storageKey);
    const pathFromRoot = relative(this.storageDirectory, path);
    if (
      pathFromRoot === '..' ||
      pathFromRoot.startsWith(`..${sep}`) ||
      pathFromRoot.includes(sep)
    ) {
      throw new NotFoundException('Verification document was not found.');
    }
    try {
      await access(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException('Verification document was not found.');
      }
      throw error;
    }
    return path;
  }

  async remove(storageKey: string): Promise<void> {
    if (!STORAGE_KEY_PATTERN.test(storageKey)) return;
    try {
      await unlink(join(this.storageDirectory, storageKey));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  async stream(storageKey: string) {
    const path = await this.getPath(storageKey);
    return createReadStream(path);
  }
}
