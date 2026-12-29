CREATE TYPE "ShoppingGroupType" AS ENUM ('FAMILY', 'FRIENDS', 'NEIGHBOURHOOD', 'OFFICE', 'CUSTOM');
CREATE TYPE "ShoppingGroupStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'ARCHIVED');
CREATE TYPE "ShoppingGroupMemberRole" AS ENUM ('OWNER', 'MEMBER');
CREATE TYPE "ShoppingGroupMemberStatus" AS ENUM ('ACTIVE', 'LEFT');
CREATE TYPE "GroupPollStatus" AS ENUM ('OPEN', 'CLOSED');

CREATE TABLE "ShoppingGroup" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "type" "ShoppingGroupType" NOT NULL,
    "description" VARCHAR(500),
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "status" "ShoppingGroupStatus" NOT NULL DEFAULT 'ACTIVE',
    "deliveryAreaCode" VARCHAR(20),
    "deliveryAreaLabel" VARCHAR(100),
    "targetAmount" DECIMAL(12,2) NOT NULL DEFAULT 1000,
    "ownerId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ShoppingGroup_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ShoppingGroupMember" (
    "id" UUID NOT NULL,
    "groupId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" "ShoppingGroupMemberRole" NOT NULL DEFAULT 'MEMBER',
    "status" "ShoppingGroupMemberStatus" NOT NULL DEFAULT 'ACTIVE',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),
    CONSTRAINT "ShoppingGroupMember_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupInvitation" (
    "id" UUID NOT NULL,
    "groupId" UUID NOT NULL,
    "createdById" UUID NOT NULL,
    "codeHash" VARCHAR(64) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "maxUses" INTEGER NOT NULL DEFAULT 20,
    "useCount" INTEGER NOT NULL DEFAULT 0,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GroupInvitation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupCartItem" (
    "id" UUID NOT NULL,
    "groupId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "variantId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GroupCartItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupCartContribution" (
    "id" UUID NOT NULL,
    "cartItemId" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GroupCartContribution_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupDiscountTier" (
    "id" UUID NOT NULL,
    "minimumAmount" DECIMAL(12,2) NOT NULL,
    "discountPercent" DECIMAL(5,2) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GroupDiscountTier_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupPoll" (
    "id" UUID NOT NULL,
    "groupId" UUID NOT NULL,
    "creatorId" UUID NOT NULL,
    "question" VARCHAR(240) NOT NULL,
    "status" "GroupPollStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    CONSTRAINT "GroupPoll_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupPollOption" (
    "id" UUID NOT NULL,
    "pollId" UUID NOT NULL,
    "label" VARCHAR(120) NOT NULL,
    CONSTRAINT "GroupPollOption_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupPollVote" (
    "id" UUID NOT NULL,
    "pollId" UUID NOT NULL,
    "optionId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GroupPollVote_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupOrder" (
    "id" UUID NOT NULL,
    "groupId" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "createdById" UUID NOT NULL,
    "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GroupOrder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupOrderItem" (
    "id" UUID NOT NULL,
    "groupOrderId" UUID NOT NULL,
    "orderItemId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "productName" VARCHAR(180) NOT NULL,
    "variantName" VARCHAR(100),
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "lineTotal" DECIMAL(12,2) NOT NULL,
    CONSTRAINT "GroupOrderItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupOrderContribution" (
    "id" UUID NOT NULL,
    "groupOrderItemId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    CONSTRAINT "GroupOrderContribution_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GroupPayment" (
    "id" UUID NOT NULL,
    "groupOrderId" UUID NOT NULL,
    "payerId" UUID NOT NULL,
    "provider" VARCHAR(50) NOT NULL,
    "providerRef" VARCHAR(200),
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GroupPayment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ShoppingGroupMember_groupId_userId_key" ON "ShoppingGroupMember"("groupId", "userId");
CREATE UNIQUE INDEX "ShoppingGroup_ownerId_name_key" ON "ShoppingGroup"("ownerId", "name");
CREATE UNIQUE INDEX "GroupInvitation_codeHash_key" ON "GroupInvitation"("codeHash");
CREATE UNIQUE INDEX "GroupDiscountTier_minimumAmount_key" ON "GroupDiscountTier"("minimumAmount");
CREATE UNIQUE INDEX "GroupPollVote_pollId_userId_key" ON "GroupPollVote"("pollId", "userId");
CREATE UNIQUE INDEX "GroupOrder_orderId_key" ON "GroupOrder"("orderId");
CREATE UNIQUE INDEX "GroupOrderItem_orderItemId_key" ON "GroupOrderItem"("orderItemId");
CREATE UNIQUE INDEX "GroupOrderContribution_groupOrderItemId_userId_key" ON "GroupOrderContribution"("groupOrderItemId", "userId");
CREATE UNIQUE INDEX "GroupCartItem_groupId_productId_variantId_key" ON "GroupCartItem"("groupId", "productId", "variantId");

CREATE INDEX "ShoppingGroup_ownerId_status_idx" ON "ShoppingGroup"("ownerId", "status");
CREATE INDEX "ShoppingGroup_isPublic_status_deliveryAreaCode_idx" ON "ShoppingGroup"("isPublic", "status", "deliveryAreaCode");
CREATE INDEX "ShoppingGroupMember_userId_status_idx" ON "ShoppingGroupMember"("userId", "status");
CREATE INDEX "ShoppingGroupMember_groupId_status_idx" ON "ShoppingGroupMember"("groupId", "status");
CREATE INDEX "GroupInvitation_groupId_expiresAt_idx" ON "GroupInvitation"("groupId", "expiresAt");
CREATE INDEX "GroupCartItem_groupId_createdAt_idx" ON "GroupCartItem"("groupId", "createdAt");
CREATE INDEX "GroupCartContribution_memberId_updatedAt_idx" ON "GroupCartContribution"("memberId", "updatedAt");
CREATE INDEX "GroupDiscountTier_active_minimumAmount_idx" ON "GroupDiscountTier"("active", "minimumAmount");
CREATE INDEX "GroupPoll_groupId_status_createdAt_idx" ON "GroupPoll"("groupId", "status", "createdAt");
CREATE INDEX "GroupPollOption_pollId_idx" ON "GroupPollOption"("pollId");
CREATE INDEX "GroupPollVote_optionId_idx" ON "GroupPollVote"("optionId");
CREATE INDEX "GroupOrder_groupId_createdAt_idx" ON "GroupOrder"("groupId", "createdAt");
CREATE INDEX "GroupOrderItem_groupOrderId_idx" ON "GroupOrderItem"("groupOrderId");
CREATE INDEX "GroupOrderContribution_userId_idx" ON "GroupOrderContribution"("userId");
CREATE INDEX "GroupPayment_groupOrderId_status_idx" ON "GroupPayment"("groupOrderId", "status");
CREATE INDEX "GroupPayment_payerId_createdAt_idx" ON "GroupPayment"("payerId", "createdAt");
CREATE UNIQUE INDEX "GroupCartItem_group_product_without_variant_key"
    ON "GroupCartItem"("groupId", "productId") WHERE "variantId" IS NULL;
CREATE UNIQUE INDEX "GroupCartItem_group_product_variant_key"
    ON "GroupCartItem"("groupId", "productId", "variantId") WHERE "variantId" IS NOT NULL;

ALTER TABLE "ShoppingGroup" ADD CONSTRAINT "ShoppingGroup_ownerId_fkey"
    FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ShoppingGroupMember" ADD CONSTRAINT "ShoppingGroupMember_groupId_fkey"
    FOREIGN KEY ("groupId") REFERENCES "ShoppingGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ShoppingGroupMember" ADD CONSTRAINT "ShoppingGroupMember_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupInvitation" ADD CONSTRAINT "GroupInvitation_groupId_fkey"
    FOREIGN KEY ("groupId") REFERENCES "ShoppingGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupInvitation" ADD CONSTRAINT "GroupInvitation_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupCartItem" ADD CONSTRAINT "GroupCartItem_groupId_fkey"
    FOREIGN KEY ("groupId") REFERENCES "ShoppingGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupCartItem" ADD CONSTRAINT "GroupCartItem_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GroupCartItem" ADD CONSTRAINT "GroupCartItem_variantId_fkey"
    FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GroupCartContribution" ADD CONSTRAINT "GroupCartContribution_cartItemId_fkey"
    FOREIGN KEY ("cartItemId") REFERENCES "GroupCartItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupCartContribution" ADD CONSTRAINT "GroupCartContribution_memberId_fkey"
    FOREIGN KEY ("memberId") REFERENCES "ShoppingGroupMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupPoll" ADD CONSTRAINT "GroupPoll_groupId_fkey"
    FOREIGN KEY ("groupId") REFERENCES "ShoppingGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupPoll" ADD CONSTRAINT "GroupPoll_creatorId_fkey"
    FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GroupPollOption" ADD CONSTRAINT "GroupPollOption_pollId_fkey"
    FOREIGN KEY ("pollId") REFERENCES "GroupPoll"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupPollVote" ADD CONSTRAINT "GroupPollVote_pollId_fkey"
    FOREIGN KEY ("pollId") REFERENCES "GroupPoll"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupPollVote" ADD CONSTRAINT "GroupPollVote_optionId_fkey"
    FOREIGN KEY ("optionId") REFERENCES "GroupPollOption"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupPollVote" ADD CONSTRAINT "GroupPollVote_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupOrder" ADD CONSTRAINT "GroupOrder_groupId_fkey"
    FOREIGN KEY ("groupId") REFERENCES "ShoppingGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GroupOrder" ADD CONSTRAINT "GroupOrder_orderId_fkey"
    FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GroupOrder" ADD CONSTRAINT "GroupOrder_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GroupOrderItem" ADD CONSTRAINT "GroupOrderItem_groupOrderId_fkey"
    FOREIGN KEY ("groupOrderId") REFERENCES "GroupOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupOrderItem" ADD CONSTRAINT "GroupOrderItem_orderItemId_fkey"
    FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupOrderItem" ADD CONSTRAINT "GroupOrderItem_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GroupOrderContribution" ADD CONSTRAINT "GroupOrderContribution_groupOrderItemId_fkey"
    FOREIGN KEY ("groupOrderItemId") REFERENCES "GroupOrderItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupOrderContribution" ADD CONSTRAINT "GroupOrderContribution_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GroupPayment" ADD CONSTRAINT "GroupPayment_groupOrderId_fkey"
    FOREIGN KEY ("groupOrderId") REFERENCES "GroupOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GroupPayment" ADD CONSTRAINT "GroupPayment_payerId_fkey"
    FOREIGN KEY ("payerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "GroupDiscountTier" ("id", "minimumAmount", "discountPercent", "updatedAt")
VALUES
    ('00000000-0000-4000-8000-000000000001', 1000, 2, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000002', 2000, 5, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000003', 3000, 8, CURRENT_TIMESTAMP);

CREATE OR REPLACE FUNCTION public.is_shopping_group_member(group_id uuid, user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT user_id = NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
       AND EXISTS (
           SELECT 1 FROM public."ShoppingGroupMember" member
           WHERE member."groupId" = group_id
             AND member."userId" = user_id
             AND member."status" = 'ACTIVE'
       );
$$;

ALTER TABLE "ShoppingGroup" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ShoppingGroupMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupInvitation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupCartItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupCartContribution" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupDiscountTier" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupPoll" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupPollOption" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupPollVote" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupOrder" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupOrderItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupOrderContribution" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupPayment" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ShoppingGroup_public_or_member_read" ON "ShoppingGroup"
    FOR SELECT USING (
        ("isPublic" AND "status" = 'ACTIVE')
        OR public.is_shopping_group_member("id", NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid)
    );
CREATE POLICY "ShoppingGroupMember_self_read" ON "ShoppingGroupMember"
    FOR SELECT USING ("userId" = NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid);
CREATE POLICY "GroupInvitation_owner_read" ON "GroupInvitation"
    FOR SELECT USING (public.is_shopping_group_member("groupId", NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid));
CREATE POLICY "GroupCartItem_member_read" ON "GroupCartItem"
    FOR SELECT USING (public.is_shopping_group_member("groupId", NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid));
CREATE POLICY "GroupCartContribution_member_read" ON "GroupCartContribution"
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM "GroupCartItem" item
            WHERE item."id" = "GroupCartContribution"."cartItemId"
              AND public.is_shopping_group_member(item."groupId", NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid)
        )
    );
CREATE POLICY "GroupDiscountTier_active_read" ON "GroupDiscountTier"
    FOR SELECT USING ("active");
CREATE POLICY "GroupPoll_member_read" ON "GroupPoll"
    FOR SELECT USING (public.is_shopping_group_member("groupId", NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid));
CREATE POLICY "GroupPollOption_member_read" ON "GroupPollOption"
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM "GroupPoll" poll
            WHERE poll."id" = "GroupPollOption"."pollId"
              AND public.is_shopping_group_member(poll."groupId", NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid)
        )
    );
CREATE POLICY "GroupPollVote_self_read" ON "GroupPollVote"
    FOR SELECT USING ("userId" = NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid);
CREATE POLICY "GroupOrder_member_read" ON "GroupOrder"
    FOR SELECT USING (public.is_shopping_group_member("groupId", NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid));
CREATE POLICY "GroupOrderItem_member_read" ON "GroupOrderItem"
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM "GroupOrder" group_order
            WHERE group_order."id" = "GroupOrderItem"."groupOrderId"
              AND public.is_shopping_group_member(group_order."groupId", NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid)
        )
    );
CREATE POLICY "GroupOrderContribution_member_read" ON "GroupOrderContribution"
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM "GroupOrderItem" item
            JOIN "GroupOrder" group_order ON group_order."id" = item."groupOrderId"
            WHERE item."id" = "GroupOrderContribution"."groupOrderItemId"
              AND public.is_shopping_group_member(group_order."groupId", NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid)
        )
    );
CREATE POLICY "GroupPayment_member_read" ON "GroupPayment"
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM "GroupOrder" group_order
            WHERE group_order."id" = "GroupPayment"."groupOrderId"
              AND public.is_shopping_group_member(group_order."groupId", NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid)
        )
    );
