ALTER TYPE "ProductStatus" ADD VALUE 'PAUSED';
ALTER TYPE "ProductStatus" ADD VALUE 'ARCHIVED';

ALTER TABLE "Product" ADD COLUMN "sellerMetadata" JSONB;
