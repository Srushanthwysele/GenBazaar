const sizeLabel = /size|waist|^age/i;
const text = value => String(value ?? "").trim();
const valueOf = entry => text(entry?.size ?? entry?.value ?? entry?.label ?? (typeof entry === "object" ? "" : entry));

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
  const label = sizeLabel.test(options?.label) ? options.label : variants[0]?.name;
  const source = sizeLabel.test(options?.label) && options.values?.length ? options.values
    : product.sizes ?? product.availableSizes ?? product.fashionAttributes?.fashionSizes ?? variants;
  const entries = Array.isArray(source) ? source : typeof source === "string" ? source.split(",") : [];
  const values = [...new Set(entries.map(valueOf).filter(Boolean))];
  if (!values.length) return null;

  const stock = {};
  for (const value of values) {
    const entry = entries.find(item => valueOf(item) === value);
    const variant = variants.find(item => valueOf(item) === value);
    const cap = Math.min(available(product), available(variant),
      available(typeof entry === "object" ? entry : null),
      available(product.stockBySize?.[value] ?? product.sizeStock?.[value] ?? options?.stock?.[value]));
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

export function itemStock(item) {
  const sizes = productSizes(item);
  if (!validSize(sizes, item.selectedOption)) return 0;
  return sizes?.stock[item.selectedOption] ?? item.stock ?? 10;
}

export function changeVariant(items, item, selectedOption) {
  if (!validSize(productSizes(item), selectedOption) || selectedOption === item.selectedOption) return items;
  const other = items.find(row => row.id === item.id && row.selectedOption === selectedOption);
  const updated = { ...item, selectedOption, selected: item.selected !== false || Boolean(other && other.selected !== false) };
  updated.quantity = Math.min(itemStock(updated), item.quantity + (other?.quantity || 0));
  return items.filter(row => row !== other).map(row => row === item ? updated : row);
}
