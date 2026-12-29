import { productColors, productVariantKey, selectedProductVariant } from "./productVariants.js";
export { productColors };

const sizeLabel = /size|waist|^age/i;
const text = value => String(value ?? "").trim();
const valueOf = entry => {
  const direct = entry?.size ?? entry?.sizeValue ?? entry?.value ?? entry?.label;
  if (direct != null && text(direct)) return text(direct);
  const namedSize = text(entry?.name).match(/\b(?:shoe\s+size|waist(?:\s+size)?|size|age(?:\s+group)?)\s*[:=-]\s*([^,|/;]+)/i);
  return namedSize ? text(namedSize[1]) : typeof entry === "object" ? "" : text(entry);
};
const labelOfVariant = entry => {
  const match = text(entry?.name).match(/^\s*(shoe\s+size|waist(?:\s+size)?|size|age(?:\s+group)?)(?:\s*[:=-].*)?\s*$/i);
  return match?.[1] || "";
};

function available(entry) {
  if (entry?.inStock === false || entry?.available === false || entry?.availability === "out_of_stock") return 0;
  const stock = typeof entry === "object" ? entry?.stock ?? entry?.quantity : entry;
  return stock != null && stock !== "" && Number.isFinite(Number(stock)) ? Math.max(0, Number(stock)) : Infinity;
}

export function productSizes(product) {
  const type = [product.productType, product.name].join(" ");
  if (product.fashionSizeChart?.type === "saree" ||
      (/\b(sarees?|saris?)\b/i.test(type) && !/\b(?:pre[- ]?)?stitched\b/i.test(type))) return null;

  const options = product.options;
  const variants = Array.isArray(product.variants)
    ? product.variants.filter(v => v?.size != null || sizeLabel.test(v?.name)) : [];
  const label = sizeLabel.test(options?.label) ? options.label : labelOfVariant(variants[0]);
  const source = sizeLabel.test(options?.label) && options.values?.length ? options.values
    : product.sizes ?? product.availableSizes ?? product.fashionAttributes?.fashionSizes ?? variants;
  const entries = Array.isArray(source) ? source : typeof source === "string" ? source.split(",") : [];
  const values = [...new Set(entries.map(valueOf).filter(Boolean))];
  if (!values.length) return null;

  const stock = {};
  for (const value of values) {
    const entry = entries.find(item => valueOf(item) === value);
    const variant = variants.find(item => {
      if (valueOf(item) !== value) return false;
      const namedColor = text(item?.name).match(/\bcolou?r\s*[:=-]\s*([^,|/;]+)/i)?.[1];
      const variantColor = item?.color ?? item?.colour ?? namedColor;
      return !product.selectedColor || !variantColor
        || String(variantColor).toLocaleLowerCase() === String(product.selectedColor).toLocaleLowerCase();
    });
    const selectedVariantStock = selectedProductVariant(
      { ...product, variantId: null, selectedVariantStock: undefined },
      value,
      product.selectedColor,
    ).stock;
    const cap = Math.min(available(product), available(variant),
      available(typeof entry === "object" ? entry : null),
      available(product.stockBySize?.[value] ?? product.sizeStock?.[value] ?? options?.stock?.[value]),
      available(selectedVariantStock));
    if (Number.isFinite(cap)) stock[value] = cap;
  }
  const title = values.some(value => /\dY$/i.test(value)) ? "Age group"
    : product.categoryId === "footwear" ? "Shoe size"
    : /\b(jeans?|trousers?|pants?|chinos?)\b/i.test(type) ? "Waist size" : label || "Size";
  return { label: title, values, stock };
}

export function validSize(sizes, value) {
  return !sizes || (sizes.values.includes(value) && sizes.stock[value] !== 0);
}

export function validColor(colors, value) {
  return !colors.length || colors.some(color => color.value === value && !color.unavailable);
}

export function itemStock(item) {
  const sizes = productSizes(item);
  const colors = productColors(item);
  if (!validSize(sizes, item.selectedOption) || !validColor(colors, item.selectedColor)) return 0;
  const selectedVariant = selectedProductVariant(item, item.selectedOption, item.selectedColor);
  const capacities = [
    sizes?.stock[item.selectedOption],
    selectedVariant.stock,
    colors.find(color => color.value === item.selectedColor)?.stock,
    item.stock,
  ].filter(value => value != null && Number.isFinite(Number(value)));
  return capacities.length ? Math.max(0, Math.min(...capacities.map(Number))) : 10;
}

export function getNextCartQuantity(item, delta) {
  const currentQuantity = Math.max(1, Number(item?.quantity) || 1);
  const stock = itemStock(item);
  const nextQuantity = currentQuantity + Number(delta);
  return stock > 0
    ? Math.max(1, Math.min(10, stock, nextQuantity))
    : Math.max(1, Math.min(10, nextQuantity));
}

export function changeVariant(items, item, selectedOption, selectedColor = item.selectedColor || "") {
  const colorChanged = selectedColor !== (item.selectedColor || "");
  const sizes = productSizes({ ...item, selectedColor });
  const requestedSizeIsValid = validSize(sizes, selectedOption);
  const nextSize = !requestedSizeIsValid && colorChanged && sizes ? "" : selectedOption;
  if ((!validSize(sizes, nextSize) && !(colorChanged && sizes && !nextSize))
    || !validColor(productColors(item), selectedColor)
    || (nextSize === item.selectedOption && !colorChanged)) return items;
  const variant = selectedProductVariant({ ...item, variantId: null, selectedVariantStock: undefined }, nextSize, selectedColor);
  const updated = {
    ...item,
    selectedOption: nextSize,
    selectedColor,
    variantId: variant.variantId,
    selectedVariantStock: variant.stock,
    ...(item.basePrice != null || item.price != null
      ? { basePrice: item.basePrice ?? item.price }
      : {}),
    ...(variant.price != null || item.basePrice != null || item.price != null
      ? { price: variant.price ?? item.basePrice ?? item.price }
      : {}),
    selected: item.selected !== false,
  };
  const key = productVariantKey(updated);
  const other = items.find(row => row !== item && productVariantKey(row) === key);
  updated.selected = item.selected !== false || Boolean(other && other.selected !== false);
  const quantity = item.quantity + (other?.quantity || 0);
  const availableStock = itemStock(updated);
  updated.quantity = availableStock > 0 ? Math.min(availableStock, quantity) : Math.max(1, quantity);
  return items.filter(row => row !== other).map(row => row === item ? updated : row);
}
