CREATE TYPE "CustomerShoppingMode" AS ENUM ('EVERYDAY', 'PREMIUM', 'LUXURY', 'ALL');

CREATE TYPE "EliteMembershipStatus" AS ENUM ('NOT_ENROLLED', 'PENDING_APPROVAL', 'ACTIVE', 'SUSPENDED');

ALTER TABLE "CustomerProfile"
ADD COLUMN "shoppingMode" "CustomerShoppingMode" NOT NULL DEFAULT 'EVERYDAY',
ADD COLUMN "eliteMembershipStatus" "EliteMembershipStatus" NOT NULL DEFAULT 'NOT_ENROLLED',
ADD COLUMN "eliteActivatedAt" TIMESTAMP(3);
