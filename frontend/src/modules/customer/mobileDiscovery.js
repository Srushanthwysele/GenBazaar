import { fashionRow, fashionFilters } from "./fashionFilters.js";

const categories = {
  Shirts: ["occasion", "pattern", "style", "fabric"],
  "T-shirts": ["neck", "print", "sleeve"],
  Jeans: ["fit", "rise", "wash"],
  Trousers: ["fit", "rise", "material"],
  Footwear: ["footStyle", "type"],
  Kurtis: ["design", "pattern", "length"],
  Sarees: ["fabric", "weave", "pattern"],
  Dresses: ["dressLength", "occasion", "pattern"],
  Lehengas: ["stitching", "embroidery", "occasion"],
};
const shops = ["brand", "seller"];
const details = ["fabric", "material", "fit", "sleeve", "pattern", "neck", "design",
  "rise", "wash", "weave", "occasion", "length", "collar", "colour", "closure", "heel"];
const baseKeys = ["category", "subcategory", "gender", "audience", "size", "age", "shoe", "waist", "stock", "discount", "rating", "delivery"];
const fitLabel = value => /fit/i.test(value) ? value : value + " Fit";

export function mobileQuery(params, base) {
  if (!params.has("f.manual")) return base;
  const pieces = [base];
  // Keep the garment visible when a long shop name and a refinement coexist.
  const hasDetail = ["fabric", "material", "fit", "colour", "sleeve"].some(key => params.has("f." + key));
  const priorityKeys = ["category", "subcategory", "type", "occasion", "footStyle", "style", "design", "dressLength",
    "pattern", "print", "neck", "weave", "rise", "wash", "sleeve", "material", "fabric", "fit",
    "colour", "brand", "seller"];
  for (const key of priorityKeys) {
    const values = params.getAll("f." + key);
    for (const value of values) {
      const label = key === "fit" ? fitLabel(value) : value;
      const current = pieces.join(" ").toLowerCase();
      if ((" " + current + " ").includes(" " + label.toLowerCase() + " ")) continue;
      if (key === "category" && current.includes(label.toLowerCase().replace(/s$/, ""))) continue;
      if (values.length === 1 && key === "type" && pieces.length === 1 && label.toLowerCase().includes(base.toLowerCase().replace(/s$/, ""))) {
        pieces[0] = label;
      } else if (key === "category" && /^(men.s |women.s |kids.? )?(fashion|wear)$/i.test(base)) {
        pieces[0] = base.replace(/fashion|wear/i, label);
      } else if (hasDetail && shops.includes(key)) {
        pieces.push(label);
      } else {
        pieces.unshift(label);
      }
    }
  }
  const ordered = new Set(priorityKeys);
  for (const key of new Set([...params.keys()].filter(name => name.startsWith("f.")))) {
    const field = key.slice(2);
    if (field === "manual" || ordered.has(field)) continue;
    for (const value of params.getAll(key)) {
      const current = pieces.join(" ").toLowerCase();
      if (!(" " + current + " ").includes(" " + value.toLowerCase() + " ")) pieces.push(value);
    }
  }
  return pieces.join(" ").trim();
}

// These are sibling types in the catalogue. Keep the shopper's price, audience
// and other constraints, replacing only the shirt category.
function relatedTypes(model, products) {
  if (!products || model.selected.category?.join() !== "Shirts") return [];
  const items = [];
  for (const [label, category, extra] of [
    ["Kurtas", "Kurtas", {}], ["Polo", "T-shirts", { neck: ["Polo"] }],
    ["Printed", "T-shirts", { print: ["Printed"] }],
  ]) {
    const params = model.parameters({ ...model.selected, category: [category], ...extra });
    params.set("q", category);
    if (category === "Kurtas") params.set("discover", "shops");
    const next = fashionFilters(products, params, { productQuery: category.toLowerCase() }, false);
    const photo = next?.results.find(product => product.image)?.image;
    if (photo) items.push({ label, photo, params, key: "category", value: label });
  }
  return items;
}

export function discovery(model, products, includeCatalogueAttributes = false) {
  const { selected, results, groups } = model;
  const rows = results.map(product => fashionRow(product, true, includeCatalogueAttributes));
  if (!results.length) return { cards: [], related: [] };
  const category = selected.category?.[0] || rows[0]?.attrs.category?.[0];
  const mixed = rows.some(row => !row.attrs.category.includes(category));
  const first = mixed ? ["category"] : categories[category] || ["type", "occasion", "pattern"];
  const store = selected.brand || selected.seller;
  const params = model.parameters();
  const specific = Object.keys(selected).filter(key => !baseKeys.includes(key));
  const material = selected.fabric || selected.material;
  const hierarchyKeys = new Set(["category", "subcategory", "type", "occasion", "style", "footStyle"]);
  const selectedRefinement = specific.some(key => !shops.includes(key) && !hierarchyKeys.has(key));
  const refine = store || material || selectedRefinement || specific.length > 1 || selected[params.get("discover")];
  const narrowed = specific.length || (params.get("discover") === "shops" && category === "Kurtas")
    || params.get("categoryPath") === "formal-shirts"
    || params.getAll("productType").length === 1;
  const byKey = new Map(groups.map(group => [group.key, group.options]));

  function options(keys, includeShared = false) {
    const items = [];
    const labels = new Set();
    const usedPhotos = new Set();
    for (const key of keys) {
      if (selected[key]) continue;
      for (const {value, count} of byKey.get(key) || []) {
        if (!count || (!includeShared && count === results.length)) continue;
        const label = key === "fit" ? fitLabel(value) : value;
        if (labels.has(label)) continue;
        const matches = r => r.product.image && r.attrs[key]?.includes(value);
        const row = rows.find(r => matches(r) && !usedPhotos.has(r.product.image)) || rows.find(matches);
        if (!row) continue;
        usedPhotos.add(row.product.image);
        labels.add(label);
        items.push({key, value, label, photo:row.product.image});
      }
    }
    return items;
  }

  const refinementKeys = [...new Set([...details, ...groups.map(group => group.key)
    .filter(key => !baseKeys.includes(key) && !shops.includes(key)
      && !["category", "subcategory", "type"].includes(key))])];
  const refinements = options(refinementKeys);
  let cards;
  if (refine) {
    // A small shop may have one matching product. Its actual fabric and fit
    // remain selectable even when every remaining item shares them.
    cards = options(refinementKeys, true).slice(0, 16);
  } else if (narrowed) {
    cards = options(shops, true);
    if (!cards.length) cards = refinements;
  } else {
    cards = options(first);
    if (category === "Shirts" && !mixed) {
      const siblings = relatedTypes(model, products);
      cards = [...cards, ...siblings].filter((item, i, list) =>
        list.findIndex(other => other.label === item.label) === i);
      const priority = ["Formal", "Casual", "Kurtas", "Polo", "Denim", "Printed", "Checked"];
      const rank = item => priority.includes(item.label) ? priority.indexOf(item.label) : priority.length;
      cards.sort((a,b) => rank(a) - rank(b));
    }
    if (!cards.length) cards = refinements.length ? refinements : options(shops);
  }
  const related = refinements.filter(item => !cards.some(card => card.label === item.label)).slice(0,6);
  return { cards, related, store };
}
