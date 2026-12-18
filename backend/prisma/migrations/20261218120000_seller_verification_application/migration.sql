ALTER TABLE "SellerProfile"
  ADD COLUMN "selectedHealthTypes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "conditionalIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "gstStatus" VARCHAR(24),
  ADD COLUMN "gstNumber" VARCHAR(15),
  ADD COLUMN "gstEligibilityConfirmed" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "healthBusinessType" VARCHAR(24),
  ADD COLUMN "healthLegalDeclaration" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "restrictedDrugDeclaration" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "sellerChecklistAcknowledged" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "sellerDeclarationAccepted" BOOLEAN NOT NULL DEFAULT false;
