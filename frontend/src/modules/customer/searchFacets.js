function unique(values) {
  return [...new Set(values.map((value) => String(value ?? "").trim()).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));
}

function readAttribute(product, names) {
  const wanted = new Set(names.map((name) => name.toLocaleLowerCase()));
  const sources = [product?.specifications, product?.attributes, product?.options, product];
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

function isInStock(product) {
  return product?.available !== false
    && product?.isAvailable !== false
    && product?.inStock !== false
    && product?.availability !== "out_of_stock"
    && !(product?.stock != null && Number.isFinite(Number(product.stock)) && Number(product.stock) <= 0);
}

export function getSearchFacetOptions(products = []) {
  const safeProducts = Array.isArray(products) ? products : [];
  return {
    categories: [...new Map(safeProducts
      .filter((product) => product?.category)
      .map((product) => [String(product.categoryId || product.category), {
        value: String(product.categoryId || product.category),
        label: product.category,
      }])).values()].sort((left, right) => left.label.localeCompare(right.label)),
    subcategories: unique(safeProducts.map((product) => product.subcategory)),
    brands: unique(safeProducts.map((product) => product.brand)),
    sizes: unique(safeProducts.flatMap(productSizes)),
    colors: unique(safeProducts.flatMap(productColors)),
    hasRatings: safeProducts.some((product) => Number(product.rating) > 0),
    hasDiscounts: safeProducts.some((product) => Number(product.originalPrice) > Number(product.price)),
    hasAvailability: safeProducts.some((product) => product.inStock != null || product.stock != null || product.availability),
    hasLocalSellers: safeProducts.some((product) => isLocalSeller(product)),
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
  const category = searchParams.get("sf.category");
  if (category && String(product?.categoryId || product?.category) !== category) return false;

  const subcategory = searchParams.get("sf.subcategory");
  if (subcategory && String(product?.subcategory || "") !== subcategory) return false;

  const brand = searchParams.get("sf.brand");
  if (brand && String(product?.brand || "").toLocaleLowerCase() !== brand.toLocaleLowerCase()) return false;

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

  const size = searchParams.get("sf.size");
  if (size && !productSizes(product).some((value) => value.toLocaleLowerCase() === size.toLocaleLowerCase())) return false;
  const color = searchParams.get("sf.color");
  if (color && !productColors(product).some((value) => value.toLocaleLowerCase() === color.toLocaleLowerCase())) return false;

  return true;
}

export function getActiveSearchFacetChips(searchParams, options) {
  const chips = [];
  const add = (key, label) => {
    if (searchParams.has(key)) chips.push({ key, value: searchParams.get(key), label });
  };
  add("sf.category", `Category: ${options.categories.find((item) => item.value === searchParams.get("sf.category"))?.label || searchParams.get("sf.category")}`);
  add("sf.subcategory", `Subcategory: ${searchParams.get("sf.subcategory")}`);
  add("sf.brand", `Brand: ${searchParams.get("sf.brand")}`);
  add("sf.minPrice", `From ₹${searchParams.get("sf.minPrice")}`);
  add("sf.maxPrice", `Up to ₹${searchParams.get("sf.maxPrice")}`);
  add("sf.rating", `${searchParams.get("sf.rating")}★ and above`);
  add("sf.discount", `${searchParams.get("sf.discount")}% off or more`);
  add("sf.availability", searchParams.get("sf.availability") === "in-stock" ? "In stock" : "Out of stock");
  add("sf.localSeller", "Local sellers only");
  add("sf.size", `Size: ${searchParams.get("sf.size")}`);
  add("sf.color", `Colour: ${searchParams.get("sf.color")}`);
  return chips;
}
