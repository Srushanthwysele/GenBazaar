const types = [
  ["T-shirts", /\b(?:t[ -]?shirts?|tees?)\b/],
  ["Shirts", /\bshirts?\b/],
  ["Jeans", /\bjeans?\b/],
  ["Trousers", /\b(?:trousers?|pants?|chinos?|palazzos?)\b/],
  ["Sarees", /\b(?:sarees?|saris?)\b/],
  ["Kurtis", /\b(?:kurtis?|kurties)\b/],
  ["Kurtas", /\bkurtas?\b/],
  ["Lehengas", /\blehengas?\b/],
  ["Dresses", /\b(?:dress(?:es)?|gowns?|frocks?)\b/],
  ["Footwear", /\b(?:footwear|shoes?|sandals?|slippers?|sneakers?|loafers?|boots?|flats?|heels?|juttis?|mojaris?|chappals?|flip[ -]?flops?)\b/],
  ["Tops", /\b(?:tops?|blouses?|tunics?|shrugs?)\b/],
  ["Outerwear", /\b(?:jackets?|blazers?|sweatshirts?|hoodies?|sweaters?|raincoats?|waistcoats?|coats?)\b/],
  ["Bottomwear", /\b(?:shorts|leggings?|skirts?|joggers?)\b/],
  ["Ethnic wear", /\b(?:ethnic wear|salwar|churidar|sherwanis?|anarkali|dupattas?)\b/],
  ["Sets", /\b(?:co[ -]?ord|tracksuits?|clothing sets?|rompers?)\b/],
  ["Nightwear", /\b(?:nightwear|sleepwear|pyjamas?)\b/],
  ["Jewellery", /\b(?:jewell?ery|necklaces?|earrings?|jhumkas?|bangles?|bracelets?|anklets?|pendants?|maang tikka|nose pins?|hair clips?|hair accessories|rings?(?! light))\b/],
  ["Socks", /\bsocks?\b/],
];
const rules = {
  Shirts: "size chest fabric style pocket collar fit sleeve pattern occasion care",
  "T-shirts": "size neck fabric fit sleeve print",
  Jeans: "waist length rise fit wash material stretch",
  Trousers: "waist length rise fit wash material stretch",
  Sarees: "fabric weave sareeLength border blouse pattern occasion care",
  Kurtis: "design size fabric neck sleeve length pattern occasion",
  Lehengas: "size fabric embroidery occasion stitching",
  Dresses: "size dressLength fit neck sleeve fabric occasion",
  Footwear: "footStyle shoe material closure heel occasion",
};
const commonClothing = "size fabric fit neck sleeve length pattern occasion care";
const labels = {
  audience: "Department", category: "Category", type: "Product type", colour: "Colour",
  chest: "Chest size (inches)", style: "Shirt style", pocket: "Pocket type",
  size: "Size", waist: "Waist size", footStyle: "Footwear style", shoe: "Shoe size", fabric: "Fabric", material: "Material",
  collar: "Collar type", fit: "Fit", sleeve: "Sleeve length", pattern: "Pattern", occasion: "Occasion",
  care: "Care instructions", neck: "Neckline", print: "Print", length: "Length", rise: "Rise",
  wash: "Wash", stretch: "Stretch", weave: "Weave", sareeLength: "Saree length", border: "Border type",
  blouse: "Blouse piece", embroidery: "Embroidery", stitching: "Stitching", dressLength: "Dress length",
  design: "Design", age: "Age group", gender: "Gender", closure: "Closure type", heel: "Heel type", brand: "Brand",
  seller: "Local seller", discount: "Discount", rating: "Customer rating", stock: "Availability", delivery: "Delivery",
  features: "Special features", origin: "Country of origin", subcategory: "Subcategory",
};
export const swatches = {
  black: "#222", white: "#fff", blue: "#3366bb", navy: "#203461", teal: "#137978", ivory: "#fffbe5",
  charcoal: "#51555a", olive: "#777839", rust: "#ac5029", wine: "#782139", natural: "#e0ceb3",
  grey: "#929292", pink: "#eb9cbd", orange: "#e58130", green: "#488853", red: "#bf3636", yellow: "#f5cd41",
  purple: "#83479c", beige: "#dfceaf", brown: "#845334", maroon: "#79172c", cream: "#fff4d4",
};
const clean = (text) => String(text ?? "").toLowerCase().replace(/['’]s\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const keyOf = (text) => clean(text).replaceAll(" ", "");
const values = (value) => [...new Set([value].flat().filter(v => typeof v === "string" || typeof v === "number")
  .map(v => String(v).trim()).filter(v => v && !/^(unknown|not specified|n\/a|none provided)$/i.test(v)))];
const department = { "fashion-men": "Men", "fashion-women": "Women", "kids-baby": "Kids" };
const fabrics = /\b(cotton|silk|chiffon|linen|georgette|denim|wool|leather|polyester|rayon|velvet|satin|nylon|viscose|khadi)\b/;
const typeOf = text => types.find(([, pattern]) => pattern.test(text))?.[0];
const rowCache = new WeakMap();

const attributeAliases = {
  color: "colour", colors: "colour", colours: "colour", fabric: "material",
  fabrics: "material", fabriccomposition: "material", materialcomposition: "material",
  fittype: "fit", sleevelength: "sleeve", sleeveless: "sleeve",
};
const metadataAttributes = new Set([
  "id", "productid", "categoryid", "category", "subcategory", "producttype", "name", "slug",
  "description", "image", "images", "hoverimage", "price", "originalprice", "sellingprice",
  "stock", "stockbysize", "instock", "rating", "ratingcount", "brand", "seller", "sellerid",
  "createdat", "updatedat", "createdby", "deliveryoptions",
]);

function catalogueAttributeKey(name) {
  const normalized = keyOf(name);
  if (attributeAliases[normalized]) return attributeAliases[normalized];
  return String(name).trim().split(/[^a-zA-Z0-9]+/).filter(Boolean)
    .map((word, index) => index ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word.toLowerCase())
    .join("");
}

function catalogueAttributes(product) {
  const attributes = {};
  const known = new Set([...Object.keys(labels).map(keyOf), ...metadataAttributes]);
  for (const source of [product.specifications, product.attributes, product.fashionAttributes, product]) {
    for (const [name, value] of Object.entries(source || {})) {
      const key = catalogueAttributeKey(name);
      if (!key || known.has(keyOf(key)) || metadataAttributes.has(keyOf(name))) continue;
      const options = values(value);
      if (!options.length || options.length > 12 || options.some(option => option.length > 80)) continue;
      attributes[key] = [...new Set([...(attributes[key] || []), ...options])];
    }
  }
  const subcategory = product.subcategory || product.specifications?.subcategory || product.attributes?.subcategory;
  if (subcategory) attributes.subcategory = values(subcategory);
  return attributes;
}

function catalogueAttributeLabel(key) {
  if (labels[key]) return labels[key];
  return String(key).replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ").replace(/\b\w/g, character => character.toUpperCase());
}

function deliveryValues(product, get) {
  const options = product.deliveryOptions ?? product.delivery;
  const list = values(get("delivery options", "delivery type", "delivery method"));
  if (options?.localDelivery === true) list.push("Local delivery");
  if (options?.shipping === true) list.push("Shipping");
  if (options?.pickup === true) list.push("Store pickup");
  if (options?.freeDelivery === true || product.freeDelivery === true) list.push("Free delivery");
  const days = product.deliveryDays ?? product.deliveryInDays ?? product.delivery?.days ?? get("delivery days");
  if (Number.isInteger(Number(days)) && Number(days) >= 0) {
    list.push(Number(days) === 0 ? "Same day" : Number(days) === 1 ? "Delivery in 1 day" : "Delivery in " + Number(days) + " days");
  }
  return list;
}

function chestSizes(chart, sizes) {
  if (!Array.isArray(chart?.rows) || !Array.isArray(chart.headers)) return [];
  const column = chart.headers.findIndex(header => /^chest \(in\)$/i.test(header));
  if (column < 0) return [];
  const available = values(sizes);
  return chart.rows.filter(row => available.includes(String(row[0]))).map(row => row[column]);
}

export function fashionRow(product, includeAccessories = false, includeCatalogueAttributes = false) {
  const p = product;
  const name = p.productType || p.specifications?.productType || p.name;
  const text = clean(name + " " + p.name);
  const accessory = !department[p.categoryId] && p.categoryId !== "footwear";
  if (accessory && !includeAccessories && p.categoryId !== "jewellery-accessories") return null;
  if (rowCache.has(product)) {
    const cached = rowCache.get(product);
    return includeCatalogueAttributes && cached
      ? { ...cached, attrs: { ...cached.attrs, ...catalogueAttributes(product) } }
      : cached;
  }
  const group = p.categoryId === "jewellery-accessories" ? "Jewellery" : accessory ? p.category : p.categoryId === "footwear" ? "Footwear" : typeOf(text);
  if (p.categoryId === "kids-baby" && !group && !/\b(?:onesies?|babywear|kidswear|apparel|clothing|outfits?)\b/.test(text)) return null;
  const fields = new Map();
  for (const source of [p.specifications, p.attributes, p.fashionAttributes, p]) {
    for (const [key, value] of Object.entries(source || {})) {
      if (value != null && value !== "") fields.set(keyOf(key), value);
    }
  }
  const get = (...keys) => keys.map(k => fields.get(keyOf(k))).find(v => values(v).length);
  const audience = department[p.categoryId] || (/\b(kids?|boys?|girls?)\b/.test(text) ? "Kids"
    : /\bwomen\b/.test(text) ? "Women" : /\bmen\b/.test(text) ? "Men" : get("gender", "intendedUser"));
  const sizes = (/size|waist/i.test(p.options?.label) && p.options.values) || get("sizes", "size", "available sizes")
    || (Array.isArray(p.variants) ? p.variants.filter(v => /size/i.test(v.name)).map(v => v.value) : []);
  const colour = get("colour", "color", "colours", "colors") || text.split(" ").find(word => Object.hasOwn(swatches, word));
  const fabric = get("fabric", "lehenga fabric", "material", "fabric composition") || text.match(fabrics)?.[1];
  const raw = {
    style: get("shirt style", "shirt form", "shirt type", "style"),
    pocket: get("pocket type", "pocket style", "pockets"),
    chest: group === "Shirts" && audience !== "Kids" ? chestSizes(p.fashionSizeChart, sizes) : [],
    footStyle: get("footwear style", "shoe type") || text.match(/\b(sneakers?|sandals?|loafers?|boots?|heels?|slippers?|formal shoes?|running shoes?)\b/)?.[1]?.replace(/^./, c => c.toUpperCase()),
    size: sizes, waist: get("waist size") || sizes, shoe: get("shoe size") || sizes,
    fabric, material: get("material") || fabric, collar: get("collar type", "collar style", "collar"),
    fit: get("fit", "fit type") || text.match(/\b(slim|regular|straight|relaxed) fit\b/)?.[1], sleeve: get("sleeve length", "sleeve type", "sleeves", "sleeve"),
    design: get("design", "kurti style"), pattern: get("pattern"), occasion: get("occasion"), care: get("care instructions", "wash care", "care"),
    neck: get("neckline", "neck type", "neck"), print: get("print", "pattern"),
    length: get("inseam", "kurti length", "garment length", "length"), rise: get("waist rise", "rise"),
    wash: get("denim wash", "wash type", "wash"), stretch: get("stretchability", "stretch"),
    weave: get("weaving technique", "weave type", "weave"), sareeLength: get("saree length", "length"),
    border: get("border", "border type"), blouse: get("blouse piece", "blouse-piece length"),
    embroidery: get("embroidery"), stitching: get("stitching", "stitching type"),
    dressLength: get("dress length", "garment length", "length"), closure: get("closure", "closure type"), heel: get("heel type"),
  };
  const attrs = { audience, category: group || "Clothing", type: name, colour };
  if (audience !== "Kids") attrs.gender = get("gender");
  if (audience === "Kids") {
    attrs.age = get("age group", "age range");
    attrs.gender = get("gender") || (/\bboys?\b/.test(text) ? "Boys" : /\bgirls?\b/.test(text) ? "Girls" : null);
  }
  const keys = accessory ? "material occasion" : rules[group] || commonClothing;
  for (const key of keys.split(" ")) attrs[key] = raw[key];
  if (audience === "Kids" && attrs.waist && values(sizes).some(size => /\dY$/i.test(size))) {
    delete attrs.waist;
    attrs.size = sizes;
  }
  attrs.brand = get("brand");
  attrs.seller = p.seller?.name || get("seller", "seller name", "business name");
  if (Number(p.originalPrice) > Number(p.price) && p.price >= 0) {
    const off = 100 * (p.originalPrice - p.price) / p.originalPrice;
    attrs.discount = [10, 20, 30, 40, 50, 60, 70].filter(n => off >= n).map(n => n + "% or more");
    if (!attrs.discount.length) attrs.discount = "Under 10%";
  }
  if (p.rating > 0 && p.rating <= 5) attrs.rating = [4, 3, 2, 1].filter(n => p.rating >= n).map(n => n + "★ & above");
  if (typeof p.inStock === "boolean" || Number.isFinite(p.stock)) {
    attrs.stock = p.inStock === false || (Number.isFinite(p.stock) && p.stock <= 0) ? "Out of stock" : "In stock";
  }
  attrs.delivery = [...deliveryValues(p, get), ...values(get("delivery date", "estimated delivery date"))];
  attrs.features = get("special features", "special feature", "features");
  attrs.origin = get("country of origin", "origin country", "country of manufacture");
  const row = { product, attrs: Object.fromEntries(Object.entries(attrs).map(([key,v]) => [key, values(v)])) };
  rowCache.set(product, row);
  return includeCatalogueAttributes
    ? { ...row, attrs: { ...row.attrs, ...catalogueAttributes(product) } }
    : row;
}

const audiences = { Men: /\b(?:men|mens|man|menswear)\b/, Women: /\b(?:women|womens|woman|ladies|womenswear)\b/, Kids: /\b(?:kids?|kidswear|children|childrens|baby|boys?|girls?)\b/ };
const prefix = "f.";
export function fashionFilters(products, params, intent, isFashionRoute, includeCatalogueAttributes = false) {
  const query = intent.productQuery || "";
  const category = typeOf(query);
  const audience = Object.keys(audiences).find(k => audiences[k].test(query));
  const fashionQuery = category || /\b(?:fashion|clothing|apparel|menswear|womenswear|kidswear|footwear|kids? wear|traditional wear|ethnic wear|topwear|bottomwear)\b/.test(query);
  if (!isFashionRoute && !fashionQuery) return null;
  let rows = products.map(product => fashionRow(product, isFashionRoute, includeCatalogueAttributes)).filter(Boolean);
  const inferred = {};
  const manual = params.has("f.manual");
  if (category) inferred.category = [category];
  if (audience) inferred.audience = [audience];
  if (audience === "Kids" && /\b(boys?|girls?)\b/.test(query)) {
    const gender = /\bboys?\b/.test(query) ? "Boys" : "Girls";
    if (rows.some(row => row.attrs.gender?.includes(gender))) inferred.gender = [gender];
  }
  const tokens = query.split(" ");
  const colours = new Set(rows.flatMap(row => row.attrs.colour).map(clean));
  const colour = tokens.find(t => Object.hasOwn(swatches,t) || t === "gray" || colours.has(t));
  const fabric = query.match(fabrics)?.[1];
  const materialKey = ["Footwear", "Jeans", "Trousers"].includes(category) ? "material" : "fabric";
  function infer(key, word) {
    const available = new Set(rows.filter(row => !category || row.attrs.category.includes(category))
      .flatMap(row => row.attrs[key] || []));
    const matches = [...available].filter(value => clean(value).split(" ").includes(word));
    inferred[key] = matches.length ? matches : [word];
  }
  if (colour) infer("colour", colour === "gray" ? "grey" : colour);
  if (fabric) infer(materialKey, fabric);
  let remaining = query.replace(/\b(?:for|the|and|in|of|wear|fashion|clothing|apparel|footwear|jewell?ery)\b/g, " ");
  if (audience) remaining = remaining.replace(audiences[audience], " ");
  if (category && !["Jewellery","Footwear","Outerwear","Tops","Bottomwear","Sets","Ethnic wear","Nightwear"].includes(category)
    && !/\b(?:gowns?|frocks?|palazzos?|chinos?)\b/.test(query)) {
    remaining = remaining.replace(types.find(([key]) => key === category)[1], " ");
  }
  if (/\btopwear\b/.test(query)) inferred.category = ["Shirts", "T-shirts", "Tops", "Outerwear"];
  if (/\bbottomwear\b/.test(query)) inferred.category = ["Jeans", "Trousers", "Bottomwear"];
  // Turn recognised phrases into removable facets before matching free text.
  const scoped = rows.filter(row => !category || row.attrs.category.includes(category));
  remaining = clean(remaining).replace(/\b(slim|regular|straight|relaxed) fit\b/g, "$1");
  for (const key of ["brand", "seller", "footStyle", "fit", "occasion", "design", "pattern", "print", "sleeve", "neck", "rise", "weave", "dressLength"]) {
    const choices = [...new Set(scoped.flatMap(row => row.attrs[key] || []))];
    const match = choices.sort((a,b) => b.length - a.length).find(value => {
      const phrase = clean(value).replace(/ fit$/, "");
      return phrase && (" " + remaining + " ").includes(" " + phrase + " ");
    });
    if (!match) continue;
    inferred[key] = [match];
    remaining = (" " + remaining + " ").replace(" " + clean(match).replace(/ fit$/, "") + " ", " ").trim();
  }
  // Match offered sizes exactly so that size S cannot match a word fragment.
  const sizeMatch = remaining.match(/\b(?:waist |shoe )?size (\w+)\b/);
  if (sizeMatch && category !== "Sarees") {
    const key = category === "Footwear" ? "shoe" : ["Jeans", "Trousers"].includes(category) ? "waist" : "size";
    infer(key, sizeMatch[1]);
    remaining = remaining.replace(sizeMatch[0], " ");
  }
  const words = remaining.replace(/\bs\b/g, " ").split(/\s+/).filter(w => w && w !== colour && w !== fabric && !/^(topwear|bottomwear)$/.test(w));
  if (words.length && !(category === "Footwear" && /^shoes?$/.test(words.join(" ")))) {
    const matches = (text) => words.every(w => text.includes(w.replace(/s$/, "")));
    const exactTypes = rows.filter(({attrs}) => (!category || attrs.category.includes(category))
      && (!audience || attrs.audience.includes(audience)) && matches(clean(attrs.type.join(" "))));
    if (exactTypes.length) {
      inferred.type = [...new Set(exactTypes.flatMap(row => row.attrs.type))];
    } else {
      rows = rows.filter(({product,attrs}) => matches(clean([product.name, ...Object.values(attrs).flat()].join(" "))));
    }
  }
  const selected = manual ? {} : inferred;
  const availableKeys = new Set([
    ...Object.keys(labels),
    ...rows.flatMap(row => Object.keys(row.attrs)),
    ...[...params.keys()].filter(key => key.startsWith(prefix) && key !== "f.manual")
      .map(key => key.slice(prefix.length)),
  ]);
  for (const key of availableKeys) {
    const legacyKey = key === "colour" ? "color" : key;
    const list = [...params.getAll(prefix + key), ...params.getAll("filter_" + legacyKey)];
    if (list.length) selected[key] = [...new Set(list)];
  }
  const price = {};
  for (const bound of ["min","max"]) {
    const key = bound + "Price";
    const value = params.has(key) ? Number(params.get(key)) : manual ? null : intent[key];
    if (Number.isFinite(value) && value >= 0) {
      price[bound] = value;
      price[bound + "Exclusive"] = params.has(key) ? params.get(bound + "Exclusive") === "1" : intent[key + "Exclusive"];
    }
  }
  const counts = new Map();
  const results = [];
  let ceiling = 0;
  // Each facet ignores its own selection, while respecting every other active filter.
  for (const {product, attrs} of rows) {
    const amount = Number(product.price);
    if (!Number.isFinite(amount)) continue;
    const misses = Object.keys(selected).filter(k => !selected[k].some(v => attrs[k]?.includes(v)));
    if (!misses.length) ceiling = Math.max(ceiling, amount);
    if (amount < price.min || amount > price.max || (price.minExclusive && amount === price.min) || (price.maxExclusive && amount === price.max)) continue;
    if (!misses.length) results.push(product);
    if (misses.length > 1) continue;
    for (const [key, list] of Object.entries(attrs)) {
      if (misses.length && misses[0] !== key) continue;
      if (!counts.has(key)) counts.set(key, new Map());
      const map = counts.get(key);
      for (const value of list) map.set(value, (map.get(value) || 0) + 1);
    }
  }
  for (const [key, list] of Object.entries(selected)) {
    if (!counts.has(key)) counts.set(key, new Map());
    for (const v of list) if (!counts.get(key).has(v)) counts.get(key).set(v, 0);
  }
  const displayLabels = { ...labels };
  for (const key of availableKeys) {
    if (!displayLabels[key]) displayLabels[key] = catalogueAttributeLabel(key);
  }
  for (const row of rows) {
    for (const key of Object.keys(row.attrs)) {
      if (!displayLabels[key]) displayLabels[key] = catalogueAttributeLabel(key);
    }
  }
  const groups = Object.keys(displayLabels).filter(key => counts.get(key)?.size).map(key => ({
    key, label: displayLabels[key], options: [...counts.get(key)].map(([value,count]) => ({value,count})),
  }));
  function parameters(next = selected, range = price) {
    const result = new URLSearchParams(params);
    for (const key of [...result.keys()]) {
      if (key.startsWith(prefix) || key.startsWith("filter_") || key === "pricePreset" || /^(min|max)(Price|Exclusive)$/.test(key)) result.delete(key);
    }
    result.set("f.manual","1");
    for (const [key,list] of Object.entries(next)) for (const value of list) result.append(prefix + key, value);
    for (const bound of ["min","max"]) {
      if (range[bound] != null) result.set(bound + "Price", range[bound]);
      if (range[bound + "Exclusive"]) result.set(bound + "Exclusive","1");
    }
    return result;
  }
  if (!groups.some(g => g.key === "gender")) {
    displayLabels.audience = "Gender";
    const departmentGroup = groups.find(g => g.key === "audience");
    if (departmentGroup) departmentGroup.label = "Gender";
  }
  return { results, groups, price, selected, manual, parameters, ceiling: Math.max(100, ceiling, price.max || 0, price.min || 0), labels: displayLabels };
}
