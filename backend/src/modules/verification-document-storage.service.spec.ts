import { BadRequestException, NotFoundException } from '@nestjs/common';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { VerificationDocumentStorageService } from './verification-document-storage.service';

describe('VerificationDocumentStorageService', () => {
  let storageDirectory: string;
  let temporaryRoot: string;
  let previousDirectory: string | undefined;
  let storage: VerificationDocumentStorageService;

  beforeEach(async () => {
    previousDirectory = process.env.SELLER_DOCUMENT_STORAGE_DIR;
    temporaryRoot = await mkdtemp(join(tmpdir(), 'genbazaar-verification-'));
    storageDirectory = join(temporaryRoot, 'private-documents');
    process.env.SELLER_DOCUMENT_STORAGE_DIR = storageDirectory;
    storage = new VerificationDocumentStorageService();
  });

  afterEach(async () => {
    if (previousDirectory === undefined) {
      delete process.env.SELLER_DOCUMENT_STORAGE_DIR;
    } else {
      process.env.SELLER_DOCUMENT_STORAGE_DIR = previousDirectory;
    }
    await rm(temporaryRoot, { recursive: true, force: true });
  });

  it('stores supported documents under opaque private names', async () => {
    const content = Buffer.from('%PDF-1.7\nsynthetic document');
    const saved = await storage.save({
      buffer: content,
      mimetype: 'application/pdf',
      originalname: 'C:\\upload\\business-proof.pdf',
      size: content.length,
    });

    expect(saved).toMatchObject({
      originalFilename: 'business-proof.pdf',
      mimeType: 'application/pdf',
      fileSize: content.length,
    });
    expect(saved.storageKey).toMatch(/^[0-9a-f-]{36}\.pdf$/i);
    await expect(
      readFile(await storage.getPath(saved.storageKey)),
    ).resolves.toEqual(content);
  });

  it('rejects mismatched file extensions and content signatures', async () => {
    await expect(
      storage.save({
        buffer: Buffer.from('%PDF-1.7'),
        mimetype: 'application/pdf',
        originalname: 'proof.png',
        size: 8,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('does not resolve a path supplied instead of a storage key', async () => {
    await expect(storage.getPath('../outside.pdf')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
