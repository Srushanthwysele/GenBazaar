export const COLLECTION_TIERS = Object.freeze({
  STANDARD: "STANDARD",
  PREMIUM: "PREMIUM",
  LUXURY: "LUXURY",
});

const DEMO_COLLECTIONS = [
  {
    category: "Men's Fashion",
    categoryId: "mens-fashion",
    brand: "DailyMrt Demo Atelier",
    matches: (product) => product?.categoryId === "fashion-men",
  },
  {
    category: "Women's Fashion",
    categoryId: "womens-fashion",
    brand: "DailyMrt Demo Atelier",
    matches: (product) => product?.categoryId === "fashion-women",
  },
  {
    category: "Kids' Fashion",
    categoryId: "kids-fashion",
    brand: "DailyMrt Demo Sprout",
    matches: (product) => product?.categoryId === "kids-baby"
      && /shirt|t-shirt|jeans|frock|dress|kurta|romper|sweatshirt|leggings|shorts|clothing|nightwear|raincoat|socks|sweater/i.test(product.name || ""),
    searchTerms: ["kidswear", "kids fashion", "children clothing"],
  },
  {
    category: "Footwear",
    categoryId: "footwear",
    brand: "DailyMrt Demo Tread",
    matches: (product) => product?.categoryId === "footwear",
  },
  {
    category: "Watches",
    categoryId: "watches",
    brand: "DailyMrt Demo Time",
    matches: (product) => ["electronics", "mobiles"].includes(product?.categoryId)
      && /watch|timepiece/i.test(product.name || ""),
  },
  {
    category: "Handbags",
    categoryId: "handbags",
    brand: "DailyMrt Demo Carry",
    matches: (product) => /handbag|purse|clutch bag|tote bag/i.test(product.name || ""),
    searchTerms: ["designer handbags", "designer bags"],
  },
  {
    category: "Jewellery",
    categoryId: "jewellery",
    brand: "DailyMrt Demo Adorn",
    matches: (product) => product?.categoryId === "jewellery-accessories"
      && !/bag|purse|watch/i.test(product.name || ""),
  },
  {
    category: "Beauty",
    categoryId: "beauty",
    brand: "DailyMrt Demo Glow",
    matches: (product) => product?.categoryId === "beauty-personal-care"
      && !/perfume|fragrance|cologne/i.test(product.name || ""),
  },
  {
    category: "Fragrances",
    categoryId: "fragrances",
    brand: "DailyMrt Demo Scent",
    matches: (product) => product?.categoryId === "beauty-personal-care"
      && /perfume|fragrance|cologne/i.test(product.name || ""),
  },
  {
    category: "Electronics",
    categoryId: "electronics",
    brand: "DailyMrt Demo Circuit",
    matches: (product) => ["electronics", "mobiles"].includes(product?.categoryId)
      && !/watch|timepiece/i.test(product.name || ""),
  },
  {
    category: "Home & Lifestyle",
    categoryId: "home-lifestyle",
    brand: "DailyMrt Demo Habitat",
    matches: (product) => ["home-furniture", "kitchen"].includes(product?.categoryId),
  },
  {
    category: "Sports & Fitness",
    categoryId: "sports-fitness",
    brand: "DailyMrt Demo Motion",
    matches: (product) => product?.categoryId === "sports-fitness"
      && !/travel bag|backpack|luggage|suitcase|duffel/i.test(product.name || ""),
  },
  {
    category: "Travel & Luggage",
    categoryId: "travel-luggage",
    brand: "DailyMrt Demo Roam",
    matches: (product) => product?.categoryId === "sports-fitness"
      && /travel bag|backpack|luggage|suitcase|duffel/i.test(product.name || ""),
    searchTerms: ["travel luggage", "travel bags"],
  },
  {
    category: "Health & Wellness",
    categoryId: "health-wellness",
    brand: "DailyMrt Demo Vital",
    matches: (product) => product?.categoryId === "health-wellness"
      && !product?.prescriptionRequired,
    searchTerms: ["wellness", "health accessories"],
  },
];

export function normalizeBrandName(value) {
  return String(value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export function brandSlug(value) {
  return normalizeBrandName(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

export function getCatalogueBrands(products = [], { includeDemoCollectionListings = false } = {}) {
  const brands = new Map();
  for (const product of Array.isArray(products) ? products : []) {
    const name = String(product?.brand ?? "").trim().replace(/\s+/g, " ");
    const key = normalizeBrandName(name);
    if (!name || !key || (product?.isDemoListing
      && !(includeDemoCollectionListings && product?.isDemoCollectionListing))) continue;
    const logo = String(product?.brandLogo ?? product?.brandMetadata?.logo ?? "").trim();
    const current = brands.get(key) || {
      name,
      logo,
      products: [],
    };
    if (!current.logo && logo) current.logo = logo;
    if (!current.products.some((item) => String(item.id) === String(product.id))) current.products.push(product);
    brands.set(key, current);
  }
  return [...brands.values()]
    .map((brand) => ({ ...brand, slug: brandSlug(brand.name) }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function createDemoCollectionProducts(products = []) {
  const demoProducts = (Array.isArray(products) ? products : [])
    .filter((product) => product?.isDemoListing
      && !product?.brand
      && !product?.isPurchaseRestricted
      && product?.inStock !== false
      && !(Number.isFinite(Number(product?.stock)) && Number(product.stock) <= 0));
  const collectionProducts = [];

  for (const [collectionIndex, collection] of DEMO_COLLECTIONS.entries()) {
    const candidates = demoProducts.filter(collection.matches);
    const uniqueCandidates = [...new Map(candidates.map((product) => [
      String(product.id),
      product,
    ])).values()];
    if (!uniqueCandidates.length) continue;

    const tierBuckets = [[], []];
    if (uniqueCandidates.length === 1) {
      tierBuckets[collectionIndex % tierBuckets.length].push(uniqueCandidates[0]);
    } else {
      uniqueCandidates.forEach((product, index) => {
        tierBuckets[index % tierBuckets.length].push(product);
      });
    }

    for (const [tierIndex, collectionTier] of [
      COLLECTION_TIERS.PREMIUM,
      COLLECTION_TIERS.LUXURY,
    ].entries()) {
      const selected = tierBuckets[tierIndex].slice(0, 4);
      for (const product of selected) {
        collectionProducts.push({
          ...product,
          brand: collection.brand,
          category: collection.category,
          sourceCategoryId: product.sourceCategoryId || product.categoryId,
          categoryId: collection.categoryId,
          collectionTier,
          collectionSearchTerms: collection.searchTerms || [],
          isDemoCollectionListing: true,
        });
      }
    }
  }

  return collectionProducts;
}

export function getProductCollectionTier(product) {
  const tier = String(product?.collectionTier ?? "").toUpperCase();
  return tier === COLLECTION_TIERS.PREMIUM || tier === COLLECTION_TIERS.LUXURY
    ? tier
    : COLLECTION_TIERS.STANDARD;
}
