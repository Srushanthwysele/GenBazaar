import {
  BusinessStatus,
  Prisma,
  ProductStatus,
  UserStatus,
  VerificationStatus,
} from '@prisma/client';

export const PUBLISHED_PRODUCT_FILTER = {
  status: ProductStatus.APPROVED,
  business: {
    is: {
      status: BusinessStatus.ACTIVE,
      seller: {
        is: {
          verificationStatus: VerificationStatus.APPROVED,
          user: { is: { status: UserStatus.ACTIVE } },
        },
      },
    },
  },
  category: {
    is: {
      active: true,
      OR: [{ parentId: null }, { parent: { is: { active: true } } }],
    },
  },
} satisfies Prisma.ProductWhereInput;
