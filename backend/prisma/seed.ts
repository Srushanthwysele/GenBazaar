import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL must be set before seeding.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const handmadeSubcategoryDefinitions = [
  { name: 'Handicrafts', slug: 'handicrafts' },
  { name: 'Handloom', slug: 'handloom' },
  { name: 'Artisan Home Products', slug: 'artisan-home' },
  { name: 'Bamboo & Cane Handicrafts', slug: 'bamboo-cane-handicrafts' },
  { name: 'Tribal & Traditional Crafts', slug: 'tribal-traditional-crafts' },
  { name: 'Handmade Jewellery', slug: 'handmade-jewellery-products' },
  { name: 'Handmade Bags & Accessories', slug: 'handmade-bags-accessories' },
  { name: 'Pottery & Terracotta', slug: 'pottery-terracotta' },
  { name: 'Wooden Handicrafts', slug: 'wooden-handicrafts' },
  { name: 'Handmade Paintings & Artwork', slug: 'handmade-paintings-artwork' },
  { name: 'Handmade Home Decor', slug: 'handmade-home-decor' },
  { name: 'Handmade Food Products', slug: 'handmade-food-products' },
  { name: 'Handmade Candles & Fragrances', slug: 'handmade-candles-fragrances' },
  { name: 'Handmade Beauty & Personal Care', slug: 'handmade-beauty-personal-care' },
  { name: 'Handmade Toys & Baby Products', slug: 'handmade-toys-baby-products' },
  { name: 'Handmade Stationery & Paper Crafts', slug: 'handmade-stationery-paper-crafts' },
  { name: 'Handmade Religious & Spiritual Products', slug: 'handmade-religious-spiritual-products' },
  { name: 'Handmade Footwear', slug: 'handmade-footwear' },
  { name: 'Handmade Gifts & Customized Products', slug: 'handmade-gifts-customized-products' },
  { name: 'Natural Fibre & Jute Crafts', slug: 'natural-fibre-jute-crafts' },
  { name: 'Handmade Carpets & Furnishings', slug: 'handmade-carpets-furnishings' },
  { name: 'Handmade Garden Products', slug: 'handmade-garden-products' },
  { name: 'Handmade Metal Crafts', slug: 'handmade-metal-crafts' },
];

async function ensureCategory(name: string, slug: string, parentId: string | null) {
  const [byName, bySlug] = await Promise.all([
    prisma.category.findUnique({ where: { name } }),
    prisma.category.findUnique({ where: { slug } }),
  ]);
  const existing = bySlug ?? byName;
  if (existing) {
    if (existing.name !== name || existing.slug !== slug || existing.parentId !== parentId) {
      throw new Error(
        `Category "${name}" already exists with a different name, slug, or parent; leaving it unchanged.`,
      );
    }
    return false;
  }

  await prisma.category.create({
    data: { name, slug, parentId },
  });
  return true;
}

async function main() {
  await prisma.role.upsert({
    where: { name: 'CUSTOMER' },
    update: {},
    create: { name: 'CUSTOMER' },
  });
  await prisma.role.upsert({
    where: { name: 'SELLER' },
    update: {},
    create: { name: 'SELLER' },
  });
  await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: { name: 'ADMIN' },
  });

  const newCategoryCount = await ensureCategory(
    'Local & Handmade Products',
    'local-handmade-products',
    null,
  ).then((created) => Number(created));
  const parent = await prisma.category.findUniqueOrThrow({
    where: { slug: 'local-handmade-products' },
    select: { id: true },
  });

  let addedSubcategoryCount = 0;
  for (const category of handmadeSubcategoryDefinitions) {
    if (await ensureCategory(category.name, category.slug, parent.id)) {
      addedSubcategoryCount += 1;
    }
  }
  console.log(
    `Ensured handmade categories: ${newCategoryCount} parent and ${addedSubcategoryCount} new subcategories.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
