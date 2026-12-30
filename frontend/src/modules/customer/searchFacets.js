function unique(values) {
  return [...new Set(values.map((value) => String(value ?? "").trim()).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));
}

function readAttribute(product, names) {
  const wanted = new Set(names.map((name) => name.toLocaleLowerCase()));
  const sources = [
    product?.specifications,
    product?.attributes,
    product?.fashionAttributes,
    product?.options,
    product,
  ];
  for (const source of sources) {
    if (!source || typeof source !== "object" || Array.isArray(source)) continue;
    for (const [key, value] of Object.entries(source)) {
      if (wanted.has(key.toLocaleLowerCase()) && value != null && value !== "") return value;
    }
  }
  return null;
}

function variantValues(product, names) {
  const wanted = new Set(names.map((name) => name.toLocaleLowerCase()));
  return (Array.isArray(product?.variants) ? product.variants : [])
    .filter((variant) => wanted.has(String(variant?.name || "").toLocaleLowerCase()))
    .map((variant) => variant?.value);
}

function values(value) {
  return (Array.isArray(value) ? value : value == null ? [] : [value])
    .flatMap((item) => typeof item === "string" ? item.split(",") : [item])
    .map((item) => String(item ?? "").trim())
    .filter(Boolean);
}

function productSizes(product) {
  return unique([
    ...values(readAttribute(product, ["size", "sizes", "available sizes"])),
    ...variantValues(product, ["size", "shoe size"]),
  ]);
}

function productColors(product) {
  return unique([
    ...values(readAttribute(product, ["color", "colour", "colors", "colours"])),
    ...variantValues(product, ["color", "colour"]),
  ]);
}

function productAttributeValues(product, names) {
  return values(readAttribute(product, names));
}

function selectedFacetValues(searchParams, key) {
  return searchParams.getAll(key);
}

function matchesSelectedValues(searchParams, key, productValues) {
  const selected = selectedFacetValues(searchParams, key);
  return !selected.length || selected.some((value) => productValues.some(
    (productValue) => String(productValue).toLocaleLowerCase() === value.toLocaleLowerCase(),
  ));
}

function isInStock(product) {
  return product?.available !== false
    && product?.isAvailable !== false
    && product?.inStock !== false
    && product?.availability !== "out_of_stock"
    && !(product?.stock != null && Number.isFinite(Number(product.stock)) && Number(product.stock) <= 0);
}

export function getSearchFacetOptions(products = []) {
  const safeProducts = Array.isArray(products) ? products : [];
  const prices = safeProducts.map((product) => Number(product?.price))
    .filter((price) => Number.isFinite(price) && price >= 0);
  return {
    categories: [...new Map(safeProducts
      .filter((product) => product?.category)
      .map((product) => [String(product.categoryId || product.category), {
        value: String(product.categoryId || product.category),
        label: product.category,
      }])).values()].sort((left, right) => left.label.localeCompare(right.label)),
    subcategories: unique(safeProducts.map((product) => product.subcategory)),
    productTypes: unique(safeProducts.map((product) => product.productType)),
    brands: unique(safeProducts.map((product) => product.brand)),
    collectionTiers: unique(safeProducts.map((product) => {
      const tier = String(product?.collectionTier || "STANDARD").toUpperCase();
      return ["PREMIUM", "LUXURY"].includes(tier) ? tier : "STANDARD";
    })).map((value) => ({
      value,
      label: value === "LUXURY" ? "Luxury" : value === "PREMIUM" ? "Premium" : "Everyday",
    })),
    sizes: unique(safeProducts.flatMap(productSizes)),
    colors: unique(safeProducts.flatMap(productColors)),
    materials: unique(safeProducts.flatMap((product) => productAttributeValues(product, ["material", "materials", "fabric", "fabric type"]))),
    patterns: unique(safeProducts.flatMap((product) => productAttributeValues(product, ["pattern", "print"]))),
    fits: unique(safeProducts.flatMap((product) => productAttributeValues(product, ["fit", "silhouette"]))),
    occasions: unique(safeProducts.flatMap((product) => productAttributeValues(product, ["occasion", "use case"]))),
    genders: unique(safeProducts.flatMap((product) => productAttributeValues(product, ["gender", "intended user"]))),
    hasRatings: safeProducts.some((product) => Number(product.rating) > 0),
    hasDiscounts: safeProducts.some((product) => Number(product.originalPrice) > Number(product.price)),
    hasAvailability: safeProducts.some((product) => product.inStock != null || product.stock != null || product.availability),
    hasLocalSellers: safeProducts.some((product) => isLocalSeller(product)),
    minimumPrice: prices.length ? prices.reduce((minimum, price) => Math.min(minimum, price), Number.POSITIVE_INFINITY) : null,
    maximumPrice: prices.length ? prices.reduce((maximum, price) => Math.max(maximum, price), Number.NEGATIVE_INFINITY) : null,
  };
}

export function isLocalSeller(product) {
  return Boolean(
    product?.isLocalSeller
    || product?.isDemoListing
    || product?.deliveryOptions?.localDelivery === true
    || product?.seller?.isLocal === true,
  );
}

export function matchesSearchFacets(product, searchParams) {
  if (!matchesSelectedValues(searchParams, "sf.category", [String(product?.categoryId || product?.category || "")])) return false;
  if (!matchesSelectedValues(searchParams, "sf.subcategory", [String(product?.subcategory || "")])) return false;
  if (!matchesSelectedValues(searchParams, "sf.productType", [String(product?.productType || "")])) return false;
  if (!matchesSelectedValues(searchParams, "sf.brand", [String(product?.brand || "")])) return false;
  const collectionTier = String(product?.collectionTier || "STANDARD").toUpperCase();
  if (!matchesSelectedValues(searchParams, "sf.collectionTier", [
    ["PREMIUM", "LUXURY"].includes(collectionTier) ? collectionTier : "STANDARD",
  ])) return false;
  if (!matchesSelectedValues(searchParams, "sf.size", productSizes(product))) return false;
  if (!matchesSelectedValues(searchParams, "sf.color", productColors(product))) return false;
  if (!matchesSelectedValues(searchParams, "sf.material", productAttributeValues(product, ["material", "materials", "fabric", "fabric type"]))) return false;
  if (!matchesSelectedValues(searchParams, "sf.pattern", productAttributeValues(product, ["pattern", "print"]))) return false;
  if (!matchesSelectedValues(searchParams, "sf.fit", productAttributeValues(product, ["fit", "silhouette"]))) return false;
  if (!matchesSelectedValues(searchParams, "sf.occasion", productAttributeValues(product, ["occasion", "use case"]))) return false;
  if (!matchesSelectedValues(searchParams, "sf.gender", productAttributeValues(product, ["gender", "intended user"]))) return false;

  const minimum = Number(searchParams.get("sf.minPrice"));
  const maximum = Number(searchParams.get("sf.maxPrice"));
  const price = Number(product?.price);
  if (searchParams.has("sf.minPrice") && (!Number.isFinite(minimum) || price < minimum)) return false;
  if (searchParams.has("sf.maxPrice") && (!Number.isFinite(maximum) || price > maximum)) return false;

  const rating = Number(searchParams.get("sf.rating"));
  if (searchParams.has("sf.rating") && (!Number.isFinite(rating) || Number(product?.rating) < rating)) return false;

  const discount = Number(searchParams.get("sf.discount"));
  if (searchParams.has("sf.discount")) {
    const originalPrice = Number(product?.originalPrice);
    const actualDiscount = originalPrice > price && originalPrice > 0
      ? ((originalPrice - price) / originalPrice) * 100
      : 0;
    if (!Number.isFinite(discount) || actualDiscount < discount) return false;
  }

  const availability = searchParams.get("sf.availability");
  if (availability === "in-stock" && !isInStock(product)) return false;
  if (availability === "out-of-stock" && isInStock(product)) return false;
  if (searchParams.get("sf.localSeller") === "1" && !isLocalSeller(product)) return false;

  return true;
}

export function getActiveSearchFacetChips(searchParams, options) {
  const chips = [];
  const add = (key, label, values = searchParams.getAll(key)) => {
    values.forEach((value) => chips.push({ key, value, id: `${key}:${value}`, label: label(value) }));
  };
  const labelByValue = (items, value) => items.find((item) => item.value === value)?.label || value;
  add("sf.category", (value) => `Category: ${labelByValue(options.categories, value)}`);
  add("sf.subcategory", (value) => `Subcategory: ${value}`);
  add("sf.productType", (value) => `Type: ${value}`);
  add("sf.brand", (value) => `Brand: ${value}`);
  add("sf.collectionTier", (value) => `Collection: ${labelByValue(options.collectionTiers, value)}`);
  add("sf.minPrice", (value) => `From ₹${value}`);
  add("sf.maxPrice", (value) => `Up to ₹${value}`);
  add("sf.rating", (value) => `${value}★ and above`);
  add("sf.discount", (value) => `${value}% off or more`);
  add("sf.availability", (value) => value === "in-stock" ? "In stock" : "Out of stock");
  add("sf.localSeller", () => "Local sellers only");
  add("sf.size", (value) => `Size: ${value}`);
  add("sf.color", (value) => `Colour: ${value}`);
  add("sf.material", (value) => `Material: ${value}`);
  add("sf.pattern", (value) => `Pattern: ${value}`);
  add("sf.fit", (value) => `Fit: ${value}`);
  add("sf.occasion", (value) => `Occasion: ${value}`);
  add("sf.gender", (value) => `For: ${value}`);
  return chips;
}
