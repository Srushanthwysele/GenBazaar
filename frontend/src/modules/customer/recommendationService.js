const PRODUCT_ATTRIBUTES = ["color", "colour", "material", "design", "style"];

function normalized(value) {
  return String(value || "").trim().toLocaleLowerCase();
}

function categoryKey(product) {
  return normalized(product.categoryId || product.category);
}

function getAttributeValues(product) {
  return PRODUCT_ATTRIBUTES
    .map((key) => product[key] || product.specifications?.[key])
    .map(normalized)
    .filter(Boolean);
}

function isAvailable(product) {
  const status = normalized(product.status);
  return product
    && product.id !== undefined
    && product.isDeleted !== true
    && product.isPurchaseRestricted !== true
    && product.isActive !== false
    && product.active !== false
    && product.imagePending !== true
    && product.image !== null
    && !product.deletedAt
    && !["deleted", "inactive", "draft", "rejected"].includes(status)
    && product.inStock !== false
    && product.availability !== "out_of_stock"
    && !(Number.isFinite(product.stock) && product.stock <= 0);
}

function popularity(product) {
  const rating = Number(product.rating) || 0;
  const count = Number(product.ratingCount) || 0;
  return rating * Math.log1p(count);
}

export function getSimilarProducts(products, currentProduct, limit = 12) {
  if (!currentProduct || !Array.isArray(products) || limit <= 0) return [];

  const currentCategory = categoryKey(currentProduct);
  const currentSubcategory = normalized(currentProduct.subcategory);
  const currentBrand = normalized(currentProduct.brand);
  const currentAttributes = new Set(getAttributeValues(currentProduct));
  const currentPrice = Number(currentProduct.price) || 0;
  const seen = new Set([String(currentProduct.id)]);

  return products
    .filter((product) => {
      if (!isAvailable(product)) return false;
      const id = String(product.id);
      if (seen.has(id) || categoryKey(product) !== currentCategory) return false;
      seen.add(id);
      return true;
    })
    .map((product, index) => {
      const sameSubcategory = currentSubcategory
        && normalized(product.subcategory) === currentSubcategory;
      const sameBrand = currentBrand && normalized(product.brand) === currentBrand;
      const sharedAttributes = getAttributeValues(product)
        .filter((attribute) => currentAttributes.has(attribute)).length;
      const price = Number(product.price) || 0;
      const priceSimilarity = currentPrice > 0 && price > 0
        ? Math.max(0, 1 - Math.abs(price - currentPrice) / currentPrice)
        : 0;
      const score = (sameSubcategory ? 100 : 0)
        + (sameBrand ? 60 : 0)
        + sharedAttributes * 20
        + priceSimilarity * 20
        + popularity(product);
      return { product, score, index };
    })
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .slice(0, limit)
    .map(({ product }) => product);
}

export function getPersonalizedProducts(products, signals, {
  categories = [],
  brands = [],
  minPrice,
  maxPrice,
  shoppingMode = "EVERYDAY",
  allowLuxury = false,
  excludeIds = [],
  limit = 8,
} = {}) {
  if (!Array.isArray(products) || !Array.isArray(signals) || limit <= 0) return [];

  const categoryAffinity = new Map();
  const brandAffinity = new Map();
  for (const product of signals) {
    const category = categoryKey(product);
    const brand = normalized(product.brand);
    if (category) categoryAffinity.set(category, (categoryAffinity.get(category) || 0) + 1);
    if (brand) brandAffinity.set(brand, (brandAffinity.get(brand) || 0) + 1);
  }

  const selectedCategories = new Set(categories.map(normalized).filter(Boolean));
  const selectedBrands = brands.map(normalized).filter(Boolean);
  const excluded = new Set(excludeIds.map(String));
  const hasMinimum = Number.isFinite(Number(minPrice));
  const hasMaximum = Number.isFinite(Number(maxPrice));
  const minimum = hasMinimum ? Number(minPrice) : null;
  const maximum = hasMaximum ? Number(maxPrice) : null;
  const mode = normalized(shoppingMode).toUpperCase();
  const explicitBrands = new Set(selectedBrands);

  return products
    .filter((product) => {
      if (!isAvailable(product) || excluded.has(String(product.id))) return false;
      const tier = normalized(product.collectionTier).toUpperCase();
      if (tier === "LUXURY" && mode === "EVERYDAY" && !allowLuxury) return false;
      if (selectedCategories.size && !selectedCategories.has(categoryKey(product))) return false;
      if (explicitBrands.size && !explicitBrands.has(normalized(product.brand))) return false;
      const price = Number(product.price);
      if (hasMinimum && (!Number.isFinite(price) || price < minimum)) return false;
      if (hasMaximum && (!Number.isFinite(price) || price > maximum)) return false;
      return true;
    })
    .map((product, index) => {
      const category = categoryKey(product);
      const brand = normalized(product.brand);
      const tier = normalized(product.collectionTier).toUpperCase();
      const tierPreference = mode === "PREMIUM" && tier === "PREMIUM"
        || mode === "LUXURY" && tier === "LUXURY" ? 30 : 0;
      const score = (categoryAffinity.get(category) || 0) * 100
        + (brandAffinity.get(brand) || 0) * 75
        + tierPreference
        + popularity(product);
      return { product, score, index };
    })
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .slice(0, limit)
    .map(({ product }) => product);
}
