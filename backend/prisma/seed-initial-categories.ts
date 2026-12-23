import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { INITIAL_MAIN_CATEGORIES } from './initial-categories';

async function seedInitialCategories() {
  if (!process.argv.includes('--confirm-initial-categories')) {
    throw new Error(
      'Pass --confirm-initial-categories to explicitly insert the approved initial categories.',
    );
  }
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be configured.');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const result = await prisma.$transaction(
      async (tx) => {
        let created = 0;
        let unchanged = 0;
        for (const [displayOrder, item] of INITIAL_MAIN_CATEGORIES.entries()) {
          const existing = await tx.category.findFirst({
            where: {
              OR: [
                { name: { equals: item.name, mode: 'insensitive' } },
                { slug: { equals: item.slug, mode: 'insensitive' } },
              ],
            },
          });
          if (existing) {
            if (
              existing.name.toLocaleLowerCase() !==
                item.name.toLocaleLowerCase() ||
              existing.slug.toLocaleLowerCase() !==
                item.slug.toLocaleLowerCase() ||
              existing.parentId !== null
            ) {
              throw new Error(
                `Existing category conflicts with approved entry "${item.name}". No categories were inserted.`,
              );
            }
            unchanged += 1;
            continue;
          }
          await tx.category.create({
            data: {
              ...item,
              active: true,
              displayOrder,
            },
          });
          created += 1;
        }
        return { created, unchanged };
      },
      { maxWait: 10_000, timeout: 60_000 },
    );
    console.log(
      `Initial category seed complete: ${result.created} created, ${result.unchanged} unchanged.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

seedInitialCategories().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Initial category seed failed.',
  );
  process.exitCode = 1;
});
