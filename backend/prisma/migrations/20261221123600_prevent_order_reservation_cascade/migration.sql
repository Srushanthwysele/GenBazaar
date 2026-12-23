BEGIN;

ALTER TABLE "InventoryReservation"
DROP CONSTRAINT "InventoryReservation_orderId_fkey";

ALTER TABLE "InventoryReservation"
ADD CONSTRAINT "InventoryReservation_orderId_fkey"
FOREIGN KEY ("orderId") REFERENCES "Order"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
