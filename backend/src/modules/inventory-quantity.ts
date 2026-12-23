import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';

export async function setProductQuantity(
  tx: Prisma.TransactionClient,
  productId: string,
  quantity: number,
) {
  const updated = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
    INSERT INTO "Inventory" ("id", "productId", "variantId", "quantity", "reserved")
    VALUES (${randomUUID()}::uuid, ${productId}::uuid, NULL, ${quantity}, 0)
    ON CONFLICT ("productId") DO UPDATE
    SET "quantity" = EXCLUDED."quantity"
    WHERE "Inventory"."reserved" <= EXCLUDED."quantity"
    RETURNING "id"
  `);
  if (updated.length !== 1) {
    throw new BadRequestException(
      'Stock cannot be set below the quantity already reserved.',
    );
  }
}
