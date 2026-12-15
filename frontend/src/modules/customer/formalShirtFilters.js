export const FORMAL_SHIRT_CATEGORY_PATHS = [
  { value: "fashion", label: "Fashion" },
  { value: "men", label: "Men" },
  { value: "clothing-accessories", label: "Clothing and Accessories" },
  { value: "topwear", label: "Topwear" },
  { value: "shirts", label: "Shirts" },
  { value: "mens-shirts", label: "Men's Shirts" },
  { value: "formal-shirts", label: "Formal Shirts" },
];

export const TOPWEAR_SUBCATEGORY_PATHS = [
  { value: "t-shirts", label: "T-Shirts" },
  { value: "casual-shirts", label: "Casual Shirts" },
  { value: "polo-t-shirts", label: "Polo T-Shirts" },
  { value: "sweatshirts", label: "Sweatshirts" },
  { value: "hoodies", label: "Hoodies" },
  { value: "jackets", label: "Jackets" },
  { value: "sweaters", label: "Sweaters" },
  { value: "blazers", label: "Blazers" },
];

export const TOPWEAR_FILTER_KEYS = [
  "brand", "color", "size", "fabric", "type", "pattern", "fit", "occasion", "collar",
  "gender", "pack", "sleeves", "rating", "delivery", "discount", "offer", "newArrival", "availability",
];

const checkboxSection = (key, label, options) => ({
  key,
  label,
  options: options.map((value) => ({ value, label: value })),
});

export const FORMAL_SHIRT_FILTER_SECTIONS = [
  checkboxSection("occasion", "OCCASION", ["Formal"]),
  checkboxSection("fabric", "FABRIC", [
    "Cotton Blend", "Pure Cotton", "Polycotton", "Lycra Blend", "Polyester", "Cotton Linen",
    "Satin", "Linen Blend", "Denim", "Cotton Lycra", "Viscose Rayon", "Corduroy", "Cotton Silk",
    "Wool Blend", "Pure Linen", "Poly Viscose", "Organic Cotton", "Lyocell", "Crepe", "Nylon",
    "Poly Silk", "Modal", "Net/Lace", "Silk Blend", "Chiffon", "Georgette", "Elastane", "Liva",
    "Hemp", "Pure Silk",
  ]),
  checkboxSection("size", "SIZE", ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"]),
  checkboxSection("color", "COLOR", [
    "Black", "White", "Blue", "Navy Blue", "Light Blue", "Grey", "Green", "Olive Green",
    "Brown", "Beige", "Pink", "Red", "Maroon", "Purple", "Yellow", "Multicolor",
  ]),
  checkboxSection("fit", "FIT", [
    "Slim Fit", "Regular Fit", "Relaxed Fit", "Tailored Fit", "Classic Fit", "Comfort Fit",
  ]),
  checkboxSection("pattern", "PATTERN", [
    "Solid", "Striped", "Checked", "Printed", "Self Design", "Textured", "Floral", "Geometric",
  ]),
  checkboxSection("sleeves", "SLEEVES", ["Full Sleeves", "Half Sleeves"]),
  {
    key: "rating",
    label: "CUSTOMER RATINGS",
    options: [
      { value: "4", label: "4★ & above" },
      { value: "3", label: "3★ & above" },
    ],
  },
  {
    key: "discount",
    label: "DISCOUNT",
    options: ["30", "40", "50", "60", "70"].map((value) => ({
      value,
      label: `${value}% or more`,
    })),
  },
  {
    key: "delivery",
    label: "DELIVERY",
    options: [{ value: "one-day", label: "Delivery in 1 day" }],
  },
  checkboxSection("collar", "COLLAR", [
    "Spread", "Cut Away", "Button Down", "Mandarin", "Slim", "Curved Collar", "Ribbed Collar",
    "Club", "Double Collar", "Collarless", "Built-up", "Lapel", "Tie up", "Peter Pan",
    "Wingtip", "Ruffle Collar", "Hood", "Pussy Bow",
  ]),
  checkboxSection("pack", "PACK OF", ["1", "2", "3 - 6", "7 - 10"]),
  {
    key: "newArrival",
    label: "NEW ARRIVALS",
    options: [{ value: "new-arrivals", label: "New Arrivals" }],
  },
  {
    key: "offer",
    label: "OFFERS",
    options: [
      { value: "buy-more-save-more", label: "Buy More, Save More" },
      { value: "special-price", label: "Special Price" },
    ],
  },
  {
    key: "availability",
    label: "AVAILABILITY",
    options: [{ value: "include-out-of-stock", label: "Include Out of Stock" }],
  },
];

const POPULAR_TOPWEAR_BRANDS = [
  "U.S. POLO ASSN.", "Allen Solly", "VAN HEUSEN", "RED TAPE", "Pepe Jeans", "Snitch",
];
const TOPWEAR_COLORS = ["White", "Multicolor", "Black", "Red", "Blue", "Green"];
const TOPWEAR_SIZES = ["2XS", "XS", "S", "M", "L", "XL"];
const TOPWEAR_FABRICS = [
  "Cotton Blend", "Polyester", "Pure Cotton", "Polycotton", "Viscose Rayon", "Lycra Blend",
  "Cotton Linen", "Satin", "Linen Blend", "Denim", "Cotton Lycra", "Corduroy", "Cotton Silk",
  "Wool Blend", "Pure Linen", "Poly Viscose", "Organic Cotton", "Lyocell", "Crepe", "Nylon",
  "Poly Silk", "Modal", "Net/Lace", "Silk Blend", "Chiffon", "Georgette", "Elastane", "Liva",
  "Hemp", "Pure Silk",
];
const TOPWEAR_TYPES = [
  "T-Shirts", "Casual Shirts", "Formal Shirts", "Polo T-Shirts", "Sweatshirts", "Hoodies",
  "Jackets", "Sweaters", "Blazers", "Kurtas",
];
const TOPWEAR_PATTERNS = [
  "Solid", "Printed", "Striped", "Checked", "Self Design", "Graphic Print", "Floral", "Textured",
];
const TOPWEAR_FITS = [
  "Regular", "Oversized", "Slim", "Comfort Fit", "Boxy", "Relaxed", "Comfort", "Compression",
  "Athletic Fit", "Tailored", "Super Slim", "Loose",
];
const TOPWEAR_OCCASIONS = [
  "Casual", "Sports", "Party", "Formal", "Festive", "Lounge Wear", "Beach Wear", "Wedding",
];
const TOPWEAR_COLLARS = [
  "Spread", "Button Down", "Mandarin", "Cut Away", "Lapel", "Curved Collar", "Slim",
  "Ribbed Collar", "Club", "Double Collar", "Collarless", "Built-up", "Tie up", "Peter Pan",
  "Wingtip", "Ruffle Collar", "Hood", "Pussy Bow",
];
const TOPWEAR_SLEEVES = ["Full Sleeves", "Half Sleeves", "Three-Quarter Sleeves", "Sleeveless"];
const TOPWEAR_RATINGS = [
  { value: "4", label: "4★ & above" },
  { value: "3", label: "3★ & above" },
];
const TOPWEAR_DELIVERY = [{ value: "one-day", label: "Delivery in 1 day" }];
const TOPWEAR_DISCOUNTS = ["30", "40", "50", "60", "70"].map((value) => ({
  value,
  label: `${value}% or more`,
}));
const TOPWEAR_OFFERS = [
  { value: "buy-more-save-more", label: "Buy More, Save More" },
  { value: "special-price", label: "Special Price" },
];
const TOPWEAR_NEW_ARRIVALS = [{ value: "new-arrivals", label: "New Arrivals" }];
const TOPWEAR_AVAILABILITY = [{ value: "include-out-of-stock", label: "Include Out of Stock" }];

export function getMenShirtFilterSections(categoryPath) {
  if (!["shirts", "mens-shirts"].includes(categoryPath)) return FORMAL_SHIRT_FILTER_SECTIONS;
  return FORMAL_SHIRT_FILTER_SECTIONS.map((section) => (
    section.key === "occasion"
      ? { ...section, options: [{ value: "Casual", label: "Casual" }] }
      : section
  ));
}

export function isMenTopwearPath(categoryPath) {
  return categoryPath === "topwear"
    || ["shirts", "mens-shirts", "formal-shirts"].includes(categoryPath)
    || TOPWEAR_SUBCATEGORY_PATHS.some((item) => item.value === categoryPath);
}

export function getMenCategoryPathLabel(categoryPath) {
  return FORMAL_SHIRT_CATEGORY_PATHS.find((item) => item.value === categoryPath)?.label
    || TOPWEAR_SUBCATEGORY_PATHS.find((item) => item.value === categoryPath)?.label;
}

export function getMenCategoryBreadcrumbs(categoryPath) {
  const topwearSubcategory = TOPWEAR_SUBCATEGORY_PATHS.find((item) => item.value === categoryPath);
  if (topwearSubcategory) {
    return [...FORMAL_SHIRT_CATEGORY_PATHS.slice(0, 4), topwearSubcategory];
  }
  const selectedIndex = FORMAL_SHIRT_CATEGORY_PATHS.findIndex((item) => item.value === categoryPath);
  return selectedIndex < 0 ? [] : FORMAL_SHIRT_CATEGORY_PATHS.slice(0, selectedIndex + 1);
}

const filterParameter = (key) => `filter_${key}`;
const normalized = (value) => String(value ?? "").trim().toLocaleLowerCase();
const specifications = (product) => product.specifications || {};

function getSizeValues(product) {
  const values = [];
  for (const variant of product.variants || []) {
    if (/size/i.test(variant.name || "")) values.push(variant.value);
  }
  if (/size/i.test(product.options?.label || "")) {
    values.push(...(product.options.values || []));
  }
  return values;
}

function getProductValues(product, key) {
  const spec = specifications(product);
  const directValues = {
    occasion: product.occasion ?? spec.occasion,
    fabric: product.fabric ?? spec.fabric ?? spec.material,
    brand: product.brand ?? spec.brand,
    color: product.color ?? spec.color,
    fit: product.fit ?? spec.fit,
    pattern: product.pattern ?? spec.pattern,
    sleeves: product.sleeves ?? product.sleeveType ?? spec.sleeves ?? spec.sleeveType,
    delivery: product.deliveryDays ?? product.deliveryInDays ?? product.delivery?.days ?? spec.deliveryDays,
    collar: product.collar ?? spec.collar,
    pack: product.packOf ?? spec.packOf,
    offer: product.offers ?? product.offer ?? spec.offers ?? spec.offer,
    sareeType: product.sareeType ?? spec.sareeType,
    sareeStyle: product.sareeStyle ?? spec.sareeStyle,
    blouseIncluded: product.blouseIncluded ?? spec.blouseIncluded,
  };
  if (key === "size") return getSizeValues(product);
  const value = directValues[key];
  if (Array.isArray(value)) return value;
  return value == null || value === "" ? [] : [value];
}

function getTopwearProductType(product) {
  const productType = product.productType ?? specifications(product).productType ?? "";
  const name = `${product.name || ""} ${productType}`;
  if (/\bpolo\b.*\b(?:t[\s-]?shirts?|tees?)\b/i.test(name)) return "Polo T-Shirts";
  if (/\b(?:t[\s-]?shirts?|tees?)\b/i.test(name)) return "T-Shirts";
  if (/\bformal\b.*\bshirts?\b/i.test(name)) return "Formal Shirts";
  if (/\bshirts?\b/i.test(name)) return "Casual Shirts";
  if (/\bhooded\s+sweatshirts?\b|\bhoodies?\b/i.test(name)) return "Hoodies";
  if (/\bsweatshirts?\b/i.test(name)) return "Sweatshirts";
  if (/\bjackets?\b/i.test(name)) return "Jackets";
  if (/\bsweaters?\b/i.test(name)) return "Sweaters";
  if (/\bblazers?\b/i.test(name)) return "Blazers";
  if (/\bkurtas?\b/i.test(name)) return "Kurtas";
  return "";
}

function uniqueOptionValues(values) {
  const seen = new Set();
  return values.filter((value) => {
    const key = normalized(value);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function optionsFromValues(values) {
  return values.map((value) => ({ value, label: value }));
}

function hasOneDayDelivery(product) {
  const rawDelivery = getProductValues(product, "delivery")[0];
  const days = Number(String(rawDelivery ?? "").match(/\d+(?:\.\d+)?/)?.[0] ?? rawDelivery);
  return Number.isFinite(days) && days <= 1;
}

function isNewArrival(product, now = Date.now()) {
  const listedAt = product.createdAt ?? product.listedAt ?? product.created_at ?? product.listed_at;
  if (!listedAt) return false;
  const timestamp = new Date(listedAt).getTime();
  const age = now - timestamp;
  return Number.isFinite(timestamp) && age >= 0 && age <= 30 * 24 * 60 * 60 * 1000;
}

function hasOffer(product, offer) {
  const offers = getProductValues(product, "offer").map(normalized);
  if (offer === "special-price") {
    return offers.includes("special price")
      || (Number(product.originalPrice) > Number(product.price) && Number(product.price) > 0);
  }
  return offers.some((value) => value.includes("buy more") && value.includes("save more"));
}

export function matchesFormalShirtFilterOption(product, key, optionValue, now = Date.now()) {
  if (key === "blouseIncluded" && optionValue === "without-blouse-piece") {
    const value = product.blouseIncluded ?? specifications(product).blouseIncluded;
    return value === false || normalized(value) === "without blouse piece";
  }
  if (key === "occasion") {
    const target = normalized(optionValue);
    const occasion = normalized(product.occasion ?? specifications(product).occasion);
    if (occasion) return occasion === target;
    const title = product.name || "";
    const titlePatterns = {
      casual: /\bcasual\b/i,
      sports: /\b(?:sports?|athletic|training)\b/i,
      party: /\bparty\b/i,
      formal: /\bformal\b/i,
      festive: /\bfestive\b/i,
      "lounge wear": /\b(?:lounge|nightwear|sleepwear)\b/i,
      "beach wear": /\bbeachwear?\b/i,
      wedding: /\bwedding\b/i,
    };
    return Boolean(titlePatterns[target]?.test(title));
  }
  if (key === "type") return getTopwearProductType(product) === optionValue;
  if (key === "gender") {
    const gender = normalized(product.gender ?? specifications(product).gender);
    if (gender) return gender === normalized(optionValue);
    return optionValue === "Men" && product.categoryId === "fashion-men";
  }
  if (key === "pattern") {
    const values = getProductValues(product, key).map(normalized);
    if (values.length) return values.includes(normalized(optionValue));
    const title = product.name || "";
    const titlePatterns = {
      Printed: /\bprinted\b/i,
      Striped: /\bstriped\b/i,
      Checked: /\bchecked\b/i,
      "Graphic Print": /\bgraphic\b/i,
      Floral: /\bfloral\b/i,
      Textured: /\btextured\b/i,
    };
    return Boolean(titlePatterns[optionValue]?.test(title));
  }
  if (key === "sleeves" && optionValue === "Sleeveless") {
    return getProductValues(product, key).map(normalized).includes("sleeveless")
      || /\bsleeveless\b/i.test(product.name || "");
  }
  if (key === "fit") {
    const values = getProductValues(product, key).map(normalized);
    return values.includes(normalized(optionValue))
      || new RegExp(`\\b${normalized(optionValue).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(product.name || "");
  }
  if (key === "pack") {
    const count = Number(getProductValues(product, key)[0]);
    if (!Number.isFinite(count)) return false;
    if (optionValue === "3-6") return count >= 3 && count <= 6;
    if (optionValue === "7-10") return count >= 7 && count <= 10;
    return count === Number(optionValue);
  }
  if (key === "rating") return Number(product.rating) >= Number(optionValue);
  if (key === "discount") {
    const price = Number(product.price);
    const originalPrice = Number(product.originalPrice);
    const discount = originalPrice > price && originalPrice > 0
      ? ((originalPrice - price) / originalPrice) * 100
      : 0;
    return discount >= Number(optionValue);
  }
  if (key === "delivery") return optionValue === "one-day" && hasOneDayDelivery(product);
  if (key === "newArrival") return optionValue === "new-arrivals" && isNewArrival(product, now);
  if (key === "offer") return hasOffer(product, optionValue);
  if (key === "availability") {
    return optionValue === "include-out-of-stock"
      && (product.inStock === false || Number(product.stock) <= 0);
  }

  const values = getProductValues(product, key).map(normalized);
  const target = normalized(optionValue);
  if (key === "fabric") return values.some((value) => value.replace(/[^a-z]/g, "").includes(target.replace(/[^a-z]/g, "")));
  return values.includes(target);
}

export function getFormalShirtFilterValues(products, key, options) {
  if (key === "brand") {
    return [...new Set(products.flatMap((product) => getProductValues(product, "brand")).filter(Boolean))]
      .sort((a, b) => String(a).localeCompare(String(b)));
  }
  const section = FORMAL_SHIRT_FILTER_SECTIONS.find((item) => item.key === key);
  return (options || section?.options || [])
    .filter((option) => products.some((product) => matchesFormalShirtFilterOption(product, key, option.value)))
    .map((option) => option.value);
}

export function getTopwearFilterSections(products, categoryPath) {
  const actualBrands = getFormalShirtFilterValues(products, "brand");
  const actualColors = uniqueOptionValues(products.flatMap((product) => getProductValues(product, "color")));
  const actualSizes = uniqueOptionValues(products.flatMap(getSizeValues));
  const actualMaterials = uniqueOptionValues(products.flatMap((product) => getProductValues(product, "fabric")));
  const actualTypes = TOPWEAR_TYPES.filter((type) => products.some((product) => getTopwearProductType(product) === type));
  const collarApplicable = !["t-shirts", "sweatshirts", "hoodies", "sweaters"].includes(categoryPath);
  const brandOptions = optionsFromValues(uniqueOptionValues([...POPULAR_TOPWEAR_BRANDS, ...actualBrands]));
  const colorOptions = optionsFromValues(uniqueOptionValues([...TOPWEAR_COLORS, ...actualColors]));
  const sizeOptions = optionsFromValues(uniqueOptionValues([...TOPWEAR_SIZES, ...actualSizes]));
  const unmatchedMaterials = actualMaterials.filter((material) => !TOPWEAR_FABRICS.some((fabric) =>
    matchesFormalShirtFilterOption({ fabric: material }, "fabric", fabric)
  ));
  const fabricOptions = optionsFromValues(uniqueOptionValues([...TOPWEAR_FABRICS, ...unmatchedMaterials]));

  return [
    { key: "brand", label: "BRAND", options: brandOptions, searchPlaceholder: "Search Brand", expandable: true },
    { key: "color", label: "COLOR", options: colorOptions, expandable: true },
    { key: "size", label: "SIZE", options: sizeOptions, searchPlaceholder: "Search Size", expandable: true },
    { key: "fabric", label: "FABRIC", options: fabricOptions, searchPlaceholder: "Search Fabric", expandable: true },
    { key: "type", label: "TYPE", options: optionsFromValues(actualTypes) },
    { key: "pattern", label: "PATTERN", options: optionsFromValues(TOPWEAR_PATTERNS) },
    { key: "fit", label: "FIT", options: optionsFromValues(TOPWEAR_FITS) },
    { key: "occasion", label: "OCCASION", options: optionsFromValues(TOPWEAR_OCCASIONS) },
    ...(collarApplicable
      ? [{ key: "collar", label: "COLLAR", options: optionsFromValues(TOPWEAR_COLLARS), expandable: true }]
      : []),
    {
      key: "gender",
      label: "GENDER",
      options: optionsFromValues(["Men", "Women", "Boys", "Girls", "Unisex"]),
    },
    {
      key: "pack",
      label: "PACK OF",
      options: [
        { value: "1", label: "1" },
        { value: "2", label: "2" },
        { value: "3-6", label: "3–6" },
        { value: "7-10", label: "7–10" },
      ],
    },
    { key: "price", label: "PRICE", options: [] },
    { key: "sleeves", label: "SLEEVES", options: optionsFromValues(TOPWEAR_SLEEVES) },
    { key: "rating", label: "CUSTOMER RATINGS", options: TOPWEAR_RATINGS },
    { key: "delivery", label: "DELIVERY", options: TOPWEAR_DELIVERY },
    { key: "discount", label: "DISCOUNT", options: TOPWEAR_DISCOUNTS },
    { key: "offer", label: "OFFERS", options: TOPWEAR_OFFERS },
    { key: "newArrival", label: "NEW ARRIVALS", options: TOPWEAR_NEW_ARRIVALS },
    { key: "availability", label: "AVAILABILITY", options: TOPWEAR_AVAILABILITY },
  ];
}

export function readFormalShirtFilters(searchParams, sections = FORMAL_SHIRT_FILTER_SECTIONS) {
  const filterSections = new Map(
    [...FORMAL_SHIRT_FILTER_SECTIONS, ...sections]
      .filter((section) => section.key !== "price")
      .map((section) => [section.key, section]),
  );
  const filters = Object.fromEntries(
    [...filterSections.keys()].map((key) => [key, searchParams.getAll(filterParameter(key))]),
  );
  return {
    ...filters,
    brand: searchParams.getAll(filterParameter("brand")),
    minPrice: searchParams.get("minPrice") || "",
    maxPrice: searchParams.get("maxPrice") || "",
    pricePreset: searchParams.get("pricePreset") || "",
  };
}

export function getFormalShirtProducts(products, filters = {}, sections = FORMAL_SHIRT_FILTER_SECTIONS) {
  const includeOutOfStock = Boolean(filters.availability?.includes("include-out-of-stock"));
  const pricePresetRanges = {
    "under-500": ["", 499],
    "500-999": [500, 999],
    "1000-1499": [1000, 1499],
    "1500-plus": [1500, ""],
  };
  return filterProductsBySelections(products, filters, sections, pricePresetRanges, includeOutOfStock);
}

const TOPWEAR_PRICE_PRESET_RANGES = {
  "under-300": ["", 299],
  "under-500": ["", 499],
  "under-700": ["", 699],
  "under-1000": ["", 999],
  "under-1500": ["", 1499],
  "1500-plus": [1500, ""],
};

function filterProductsBySelections(products, filters, sections, pricePresetRanges, includeOutOfStock) {
  const [presetMinimum, presetMaximum] = pricePresetRanges[filters.pricePreset] || ["", ""];
  const minimumValue = filters.pricePreset ? presetMinimum : filters.minPrice;
  const maximumValue = filters.pricePreset ? presetMaximum : filters.maxPrice;
  const minPrice = minimumValue === "" || minimumValue == null ? -Infinity : Number(minimumValue);
  const maxPrice = maximumValue === "" || maximumValue == null ? Infinity : Number(maximumValue);

  return products.filter((product) => {
    if (!includeOutOfStock && (product.inStock === false || Number(product.stock) <= 0)) return false;
    const price = Number(product.price);
    if (!Number.isFinite(price) || price < minPrice || price > maxPrice) return false;

    for (const section of sections) {
      if (["availability", "brand", "price"].includes(section.key)) continue;
      const selected = filters[section.key] || [];
      if (selected.length && !selected.some((value) => matchesFormalShirtFilterOption(product, section.key, value))) {
        return false;
      }
    }

    if ((filters.brand || []).length
      && !filters.brand.some((brand) => matchesFormalShirtFilterOption(product, "brand", brand))) {
      return false;
    }
    return true;
  });
}

export function getTopwearPricePresets(products) {
  const prices = getAvailableFormalShirtPrices(products);
  return Object.entries(TOPWEAR_PRICE_PRESET_RANGES).map(([value, [minimum, maximum]]) => {
    const lower = minimum === "" ? -Infinity : Number(minimum);
    const upper = maximum === "" ? Infinity : Number(maximum);
    const available = prices.some((price) => price >= lower && price <= upper);
    const label = value === "1500-plus"
      ? "₹1,500+"
      : `Under ₹${Number(maximum + 1).toLocaleString("en-IN")}`;
    return { value, label, min: minimum, max: maximum, available };
  });
}

export function getTopwearProducts(products, filters = {}, sections = []) {
  return filterProductsBySelections(products, filters, sections, TOPWEAR_PRICE_PRESET_RANGES,
    Boolean(filters.availability?.includes("include-out-of-stock")));
}

export function getProductsForMenCategoryPath(products, path) {
  const menProducts = products.filter((product) => product.categoryId === "fashion-men");
  if (["fashion", "men", "clothing-accessories", ""].includes(path)) return menProducts;
  if (path === "topwear") {
    return menProducts.filter((product) =>
      /\b(?:shirts?|t[\s-]?shirts?|tees?|sweatshirts?|hoodies?|kurtas?|jackets?|sweaters?|blazers?)\b/i.test(product.name)
    );
  }
  if (path === "casual-shirts") {
    return menProducts.filter((product) => getTopwearProductType(product) === "Casual Shirts");
  }
  if (path === "t-shirts" || path === "polo-t-shirts") {
    const expectedType = path === "polo-t-shirts" ? "Polo T-Shirts" : "T-Shirts";
    return menProducts.filter((product) => getTopwearProductType(product) === expectedType);
  }
  if (["sweatshirts", "hoodies", "jackets", "sweaters", "blazers"].includes(path)) {
    const expectedType = TOPWEAR_SUBCATEGORY_PATHS.find((item) => item.value === path)?.label;
    return menProducts.filter((product) => getTopwearProductType(product) === expectedType);
  }
  if (path === "shirts" || path === "mens-shirts") {
    return menProducts.filter((product) =>
      /\bshirts?\b/i.test(product.name) && !/\b(?:t|tee)[\s-]*shirts?\b/i.test(product.name)
    );
  }
  if (path === "formal-shirts") {
    return menProducts.filter((product) => /\bformal shirts?\b/i.test(product.name));
  }
  return menProducts;
}

export function getAvailableFormalShirtPrices(products) {
  return [...new Set(products.map((product) => Number(product.price)).filter((price) => Number.isFinite(price) && price > 0))]
    .sort((a, b) => a - b);
}

export function getFormalShirtPricePresets(products) {
  const prices = getAvailableFormalShirtPrices(products);
  const candidates = [
    { value: "under-500", label: "Under ₹500", min: "", max: 499 },
    { value: "500-999", label: "₹500 – ₹999", min: 500, max: 999 },
    { value: "1000-1499", label: "₹1,000 – ₹1,499", min: 1000, max: 1499 },
    { value: "1500-plus", label: "₹1500+", min: 1500, max: "" },
  ];
  return candidates.filter((preset) => preset.value === "1500-plus"
    || prices.some((price) => price >= (preset.min === "" ? -Infinity : preset.min)
      && price <= (preset.max === "" ? Infinity : preset.max)));
}
