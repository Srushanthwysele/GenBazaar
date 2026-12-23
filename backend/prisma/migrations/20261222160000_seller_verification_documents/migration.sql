CREATE TABLE "SellerVerificationSubmission" (
  "id" UUID NOT NULL,
  "sellerId" UUID NOT NULL,
  "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
  "requiredDocumentTypes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "reason" TEXT,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  "reviewedBy" UUID,
  CONSTRAINT "SellerVerificationSubmission_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "BusinessDocument"
  ADD COLUMN "submissionId" UUID,
  ADD COLUMN "originalFilename" VARCHAR(255),
  ADD COLUMN "mimeType" VARCHAR(100),
  ADD COLUMN "fileSize" INTEGER,
  ADD COLUMN "reviewerName" VARCHAR(100),
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "reviewedAt" TIMESTAMP(3),
  ADD COLUMN "submittedAt" TIMESTAMP(3);

CREATE INDEX "BusinessDocument_businessId_type_version_idx"
  ON "BusinessDocument"("businessId", "type", "version");
CREATE INDEX "BusinessDocument_submissionId_type_status_idx"
  ON "BusinessDocument"("submissionId", "type", "status");
CREATE INDEX "SellerVerificationSubmission_sellerId_submittedAt_idx"
  ON "SellerVerificationSubmission"("sellerId", "submittedAt");
CREATE INDEX "SellerVerificationSubmission_status_submittedAt_idx"
  ON "SellerVerificationSubmission"("status", "submittedAt");

ALTER TABLE "BusinessDocument"
  ADD CONSTRAINT "BusinessDocument_submissionId_fkey"
  FOREIGN KEY ("submissionId") REFERENCES "SellerVerificationSubmission"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "SellerVerificationSubmission"
  ADD CONSTRAINT "SellerVerificationSubmission_sellerId_fkey"
  FOREIGN KEY ("sellerId") REFERENCES "SellerProfile"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "SellerVerificationSubmission_reviewedBy_fkey"
  FOREIGN KEY ("reviewedBy") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
