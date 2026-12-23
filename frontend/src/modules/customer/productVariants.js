const text = (value) => String(value ?? "").trim();

function colorName(entry) {
  const direct = entry?.color ?? entry?.colour ?? entry?.colorName ?? entry?.colourName;
  if (direct != null && text(direct)) return text(direct);
  const name = text(entry?.name);
  const namedColor = name.match(/\bcolou?r\s*[:=-]\s*([^,|/;]+)/i);
  if (namedColor) return text(namedColor[1]);
  if (/\bcolou?r\b/i.test(name) && entry?.value != null) return text(entry.value);
  return "";
}

function colorUnavailable(entry) {
  const stock = entry?.stock ?? entry?.quantity;
  return entry?.inStock === false
    || entry?.available === false
    || entry?.availability === "out_of_stock"
    || (stock != null && stock !== "" && Number(stock) <= 0);
}

function normalizeColor(entry, product, source = "catalogue") {
  const value = typeof entry === "string" ? text(entry) : colorName(entry) || text(entry?.value ?? entry?.label);
  if (!value) return null;
  const id = typeof entry === "object" && (entry.id ?? entry.variantId)
    ? String(entry.id ?? entry.variantId)
    : `${product.id}:color:${value.toLocaleLowerCase()}`;
  const stock = typeof entry === "object" ? entry.stock ?? entry.quantity : undefined;
  return {
    id,
    value,
    label: value,
    stock: stock == null || stock === "" || !Number.isFinite(Number(stock)) ? undefined : Math.max(0, Number(stock)),
    unavailable: typeof entry === "object" && colorUnavailable(entry),
    image: typeof entry === "object" ? entry.image ?? entry.imageUrl ?? entry.src ?? null : null,
    images: typeof entry === "object" ? entry.images ?? [] : [],
    swatch: typeof entry === "object" ? entry.swatch ?? entry.hex ?? entry.colorCode ?? null : null,
    variantId: typeof entry === "object" ? entry.variantId ?? entry.id ?? null : null,
    source,
  };
}

export function productColors(product) {
  if (!product) return [];
  const options = product.options?.values?.length && /colou?r/i.test(product.options.label || "")
    ? product.options.values
    : [];
  const explicit = [
    ...(Array.isArray(product.colorVariants) ? product.colorVariants : []),
    ...(Array.isArray(product.colourVariants) ? product.colourVariants : []),
    ...options,
  ];
  const namedVariants = (Array.isArray(product.variants) ? product.variants : [])
    .filter((variant) => colorName(variant));
  const source = explicit.length
    ? explicit.map((entry) => normalizeColor(entry, product, "catalogue"))
    : [...new Map(namedVariants.map((variant) => [colorName(variant).toLocaleLowerCase(), variant]))
      .values()].map((representative) => {
      const value = colorName(representative);
      const matching = namedVariants.filter((variant) => colorName(variant).toLocaleLowerCase() === value.toLocaleLowerCase());
      const hasSizeVariants = matching.some((variant) => variantSize(variant));
      const stocks = matching.map((variant) => variant.stock ?? variant.quantity)
        .filter((stock) => stock != null && stock !== "" && Number.isFinite(Number(stock)))
        .map(Number);
      const hasUnknownStock = matching.some((variant) => {
        const stock = variant.stock ?? variant.quantity;
        return stock == null || stock === "" || !Number.isFinite(Number(stock));
      });
      const color = normalizeColor({
        ...representative,
        color: value,
        stock: stocks.length && !hasUnknownStock
          ? stocks.reduce((total, stock) => total + Math.max(0, stock), 0)
          : undefined,
        inStock: matching.some((variant) => !colorUnavailable(variant)),
      }, product, "variant");
      return { ...color, variantId: hasSizeVariants ? null : color.variantId };
    });
  const colors = source.filter(Boolean);
  const seen = new Set();
  const unique = colors.filter((color) => {
    const key = color.value.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (unique.length) return unique;

  const specifications = product.specifications || {};
  const catalogueColor = specifications.Colour ?? specifications.colour ?? specifications.color;
  return typeof catalogueColor === "string" && catalogueColor.trim()
    ? [normalizeColor(catalogueColor, product, "catalogue")]
    : [];
}

export function initialProductColor(product) {
  if (!product) return "";
  const colors = productColors(product);
  const selected = colors.find((color) => !color.unavailable
    && (color.value === product.selectedColor || color.id === product.selectedColor));
  if (selected) return selected.value;
  const optionDefault = /colou?r/i.test(product.options?.label || "")
    ? colors.find((color) => !color.unavailable && color.value === product.options.defaultValue)
    : null;
  if (optionDefault) return optionDefault.value;
  const defaultColor = colors.find((color) => {
    const declaredColors = [
      ...(Array.isArray(product.colorVariants) ? product.colorVariants : []),
      ...(Array.isArray(product.colourVariants) ? product.colourVariants : []),
    ];
    const entry = declaredColors
      .find((candidate) => String(candidate.id ?? candidate.value ?? candidate.color ?? candidate.colour) === color.id
        || String(candidate.value ?? candidate.color ?? candidate.colour ?? candidate.name) === color.value);
    return !color.unavailable && (entry?.isDefault === true || entry?.default === true);
  });
  if (defaultColor) return defaultColor.value;
  return colors.length === 1 ? colors[0].value : "";
}

function variantSize(variant) {
  const direct = variant?.size ?? variant?.sizeValue ?? variant?.sizeName;
  if (direct != null && text(direct)) return text(direct);
  const name = text(variant?.name);
  const match = name.match(/\b(?:shoe\s+size|waist(?:\s+size)?|size|age(?:\s+group)?)\s*[:=-]\s*([^,|/;]+)/i);
  if (match) return text(match[1]);
  return /\b(?:shoe\s+size|waist(?:\s+size)?|size|age(?:\s+group)?)\b/i.test(name)
    && variant?.value != null
    ? text(variant.value)
    : "";
}

function variantColor(variant) {
  return colorName(variant);
}

export function selectedProductVariant(product, selectedSize = "", selectedColor = "") {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const hasVariantColors = variants.some((variant) => variantColor(variant));
  const matchingVariant = variants.find((variant) => {
    const size = variantSize(variant);
    const color = variantColor(variant);
    if (selectedSize && size && size.toLocaleLowerCase() !== String(selectedSize).toLocaleLowerCase()) return false;
    if (selectedSize && !size && !color && variant?.value != null && String(variant.value) !== String(selectedSize)) return false;
    if (selectedColor && hasVariantColors && (!color || color.toLocaleLowerCase() !== selectedColor.toLocaleLowerCase())) return false;
    return Boolean((selectedSize && (size || variant?.value != null)) || (selectedColor && color));
  });
  const idVariant = product?.variantId == null
    ? null
    : variants.find((variant) => String(variant.id) === String(product.variantId));
  const idVariantMatches = idVariant
    && (!selectedSize || !variantSize(idVariant) || variantSize(idVariant).toLocaleLowerCase() === String(selectedSize).toLocaleLowerCase())
    && (!selectedColor || !hasVariantColors || variantColor(idVariant).toLocaleLowerCase() === selectedColor.toLocaleLowerCase());
  const selected = matchingVariant || (idVariantMatches ? idVariant : null);
  const color = productColors(product).find((entry) => entry.value === selectedColor);
  const hasCombinedVariants = Boolean(selectedSize && selectedColor
    && variants.some((variant) => variantSize(variant) && variantColor(variant)));
  if (!selected && hasCombinedVariants) return { variantId: null, stock: 0 };
  const stock = selected?.stock ?? selected?.quantity ?? color?.stock;
  const price = selected?.price == null || !Number.isFinite(Number(selected.price))
    ? undefined
    : Number(selected.price);
  return {
    variantId: selected?.id ?? color?.variantId ?? null,
    stock: stock == null || stock === "" || !Number.isFinite(Number(stock)) ? undefined : Math.max(0, Number(stock)),
    ...(price === undefined ? {} : { price }),
  };
}

function normalizeImage(image, fallbackAlt) {
  if (typeof image === "string") {
    const src = image.trim();
    return src ? { src, alt: fallbackAlt } : null;
  }
  if (!image || typeof image !== "object") return null;
  const src = text(image.url ?? image.src ?? image.imageUrl ?? image.path);
  return src ? { src, alt: text(image.altText ?? image.alt) || fallbackAlt } : null;
}

export function productImageViews(product, color) {
  if (!product) return [];
  const colorLabel = text(color?.value ?? color);
  const variantImages = color && typeof color === "object"
    ? [color.image, ...(Array.isArray(color.images) ? color.images : [])]
    : [];
  const productImages = [
    ...(Array.isArray(product.images) ? product.images : []),
    ...(Array.isArray(product.additionalImages) ? product.additionalImages : []),
    product.hoverImage,
    product.image,
  ];
  const normalize = (images) => images
    .map((image, index) => normalizeImage(image, `${product.name || "Product"}${index ? ` view ${index + 1}` : ""}`))
    .filter(Boolean);
  const selected = normalize(variantImages);
  const catalogue = normalize(productImages);
  const matchingColor = colorLabel
    ? catalogue.filter((image) => image.alt.toLocaleLowerCase().includes(colorLabel.toLocaleLowerCase()))
    : [];
  const ordered = [...selected, ...matchingColor, ...catalogue];
  const seen = new Set();
  return ordered.filter((image) => {
    if (seen.has(image.src)) return false;
    seen.add(image.src);
    return true;
  });
}

export function productVariantKey(item) {
  return JSON.stringify([
    String(item?.id ?? ""),
    String(item?.variantId ?? ""),
    String(item?.selectedOption ?? ""),
    String(item?.selectedColor ?? ""),
  ]);
}
