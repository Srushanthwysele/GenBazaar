ALTER TABLE "SellerProfile"
  ADD COLUMN "signatureStatus" VARCHAR(24) NOT NULL DEFAULT 'NOT_STARTED',
  ADD COLUMN "signatureReference" VARCHAR(160);
ALTER TABLE "SellerProfile"
  ADD COLUMN "selectedSubcategories" JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE "SellerProfile"
  ADD COLUMN "sellerAuthorised" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "eSignConsent" BOOLEAN NOT NULL DEFAULT false;
