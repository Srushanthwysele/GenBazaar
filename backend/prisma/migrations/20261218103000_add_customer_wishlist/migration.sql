-- CreateTable
CREATE TABLE "WishlistEntry" (
    "id" UUID NOT NULL,
    "customerId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WishlistEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WishlistEntry_customerId_productId_key" ON "WishlistEntry"("customerId", "productId");

-- CreateIndex
CREATE INDEX "WishlistEntry_customerId_createdAt_idx" ON "WishlistEntry"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "WishlistEntry_productId_idx" ON "WishlistEntry"("productId");

-- AddForeignKey
ALTER TABLE "WishlistEntry" ADD CONSTRAINT "WishlistEntry_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WishlistEntry" ADD CONSTRAINT "WishlistEntry_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
