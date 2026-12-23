ALTER TABLE "Order"
ADD COLUMN "checkoutRequestId" UUID,
ADD COLUMN "deliveryName" VARCHAR(100),
ADD COLUMN "deliveryPhone" VARCHAR(24);

CREATE UNIQUE INDEX "Order_checkoutRequestId_key"
ON "Order"("checkoutRequestId");
