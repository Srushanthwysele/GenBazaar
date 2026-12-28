CREATE TYPE "BusinessActivationStatus" AS ENUM (
  'DRAFT',
  'PENDING',
  'APPROVED',
  'REJECTED'
);

ALTER TABLE "Business"
  ADD COLUMN "activationStatus" "BusinessActivationStatus" NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN "activationRequestedAt" TIMESTAMP(3),
  ADD COLUMN "activationReviewedAt" TIMESTAMP(3),
  ADD COLUMN "activationReviewedBy" UUID,
  ADD COLUMN "activationReviewReason" TEXT;

UPDATE "Business"
SET "activationStatus" = 'APPROVED'
WHERE "status" = 'ACTIVE';

ALTER TABLE "Business"
  ADD CONSTRAINT "Business_activationReviewedBy_fkey"
  FOREIGN KEY ("activationReviewedBy") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Business_activationStatus_activationRequestedAt_idx"
  ON "Business"("activationStatus", "activationRequestedAt");
