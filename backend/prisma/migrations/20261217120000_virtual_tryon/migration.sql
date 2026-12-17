CREATE TYPE "VirtualTryOnStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'DELETED');

CREATE TABLE "VirtualTryOnRequest" (
  "id" UUID NOT NULL,
  "customerId" UUID NOT NULL,
  "productId" VARCHAR(180) NOT NULL,
  "productName" VARCHAR(180) NOT NULL,
  "productCategory" VARCHAR(100) NOT NULL,
  "status" "VirtualTryOnStatus" NOT NULL DEFAULT 'QUEUED',
  "provider" VARCHAR(40) NOT NULL DEFAULT 'fashn',
  "providerPredictionId" VARCHAR(160),
  "idempotencyKey" VARCHAR(100),
  "parentRequestId" UUID,
  "creditsConsumed" INTEGER NOT NULL DEFAULT 0,
  "estimatedCost" DECIMAL(10,4) NOT NULL DEFAULT 0,
  "isDemo" BOOLEAN NOT NULL DEFAULT true,
  "consentAt" TIMESTAMP(3) NOT NULL,
  "sourcePhotoDeletedAt" TIMESTAMP(3),
  "resultExpiresAt" TIMESTAMP(3),
  "errorCode" VARCHAR(80),
  "feedback" VARCHAR(24),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VirtualTryOnRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "VirtualTryOnSettings" (
  "id" VARCHAR(40) NOT NULL DEFAULT 'global',
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "dailyLimit" INTEGER NOT NULL DEFAULT 2,
  "dailySpendLimitCredits" INTEGER NOT NULL DEFAULT 20,
  "monthlySpendLimitCredits" INTEGER NOT NULL DEFAULT 200,
  "concurrencyLimit" INTEGER NOT NULL DEFAULT 2,
  "estimatedCostPerCredit" DECIMAL(10,4) NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VirtualTryOnSettings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "VirtualTryOnRequest_providerPredictionId_key" ON "VirtualTryOnRequest"("providerPredictionId");
CREATE UNIQUE INDEX "VirtualTryOnRequest_idempotencyKey_key" ON "VirtualTryOnRequest"("idempotencyKey");
CREATE INDEX "VirtualTryOnRequest_customerId_createdAt_idx" ON "VirtualTryOnRequest"("customerId", "createdAt");
CREATE INDEX "VirtualTryOnRequest_status_createdAt_idx" ON "VirtualTryOnRequest"("status", "createdAt");
CREATE INDEX "VirtualTryOnRequest_productId_status_idx" ON "VirtualTryOnRequest"("productId", "status");

ALTER TABLE "VirtualTryOnRequest" ADD CONSTRAINT "VirtualTryOnRequest_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VirtualTryOnRequest" ADD CONSTRAINT "VirtualTryOnRequest_parentRequestId_fkey" FOREIGN KEY ("parentRequestId") REFERENCES "VirtualTryOnRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
