import { SlidersHorizontal } from "lucide-react";
import { fashionRow } from "../fashionFilters";
import { formatCurrency } from "../../../services/cartPricing";
import "./MobileFashionDiscovery.css";

function choices(model) {
  const { results, selected, groups } = model;
  const categories = groups.find(g => g.key === "category")?.options;
  const category = selected.category?.[0] || (categories?.length === 1 && categories[0].value);
  const first = {
    Shirts: ["occasion", "pattern", "style"], Sarees: ["fabric", "weave"],
    Jeans: ["fit", "rise"], Trousers: ["fit", "rise"], Footwear: ["footStyle"],
    Kurtis: ["design", "pattern", "length"], Dresses: ["dressLength", "occasion"],
  };
  const kids = selected.audience?.includes("Kids");
  const start = kids ? ["age", "type"] : first[category] || ["category", "type"];
  const refined = Object.keys(selected).some(k => !["category", "audience", "gender"].includes(k));
  const priority = [...(refined ? ["brand", "seller"] : []), ...start, "brand", "seller",
    "fit", "fabric", "pattern", "sleeve", "occasion", "type", "colour", "material", "neck", "wash", "embroidery", "length"];
  // Index only matching photos so refinements never fall back to unrelated products.
  const keys = [...new Set(priority)].filter(key => !selected[key]);
  const photos = new Map();
  for (const product of results) {
    if (!product.image) continue;
    const attrs = fashionRow(product, true)?.attrs;
    for (const key of keys) {
      for (const value of attrs?.[key] || []) {
        const id = key + ":" + value;
        if (!photos.has(id)) photos.set(id, product.image);
      }
    }
  }
  const seen = new Set(Object.values(selected).flat());
  const buckets = keys.map(key => {
    const group = groups.find(g => g.key === key);
    return (group?.options || []).flatMap(({value, count}) => {
      if (!count || count === results.length || seen.has(value)) return [];
      seen.add(value);
      const photo = photos.get(key + ":" + value);
      const label = key === "fit" && !/fit/i.test(value) ? value + " Fit" : value;
      return [{key, value, label, photo}];
    });
  });
  // Mix sellers with styles even when a category has dozens of shops.
  const firstCount = refined ? 2 : 6;
  return buckets.flatMap((bucket, i) => bucket.slice(0, i ? 2 : firstCount))
    .concat(buckets.flatMap((bucket, i) => bucket.slice(i ? 2 : firstCount)));
}

export default function MobileFashionDiscovery({ demo, model, change, open, sort }) {
  const {selected, price, results} = model;
  const options = choices(model);
  const cards = options.filter(o => o.photo).slice(0, 20);
  const related = options.filter(o => !["seller","brand","type","category"].includes(o.key)).slice(0, 6);
  const prices = [...new Set(results.map(p => Number(p.price)))].sort((a,b) => a-b);
  const threshold = prices[Math.floor((prices.length - 1) / 2)];
  const category = selected.category?.length === 1 ? selected.category[0].toLowerCase() : "";
  const apply = ({key, value}) => change(model.parameters({...selected, [key]: [value]}));
  const quick = ["brand","size","waist","shoe","colour","gender","audience","fabric","fit","sleeve","discount","rating","delivery"];
  const rank = key => quick.includes(key) ? quick.indexOf(key) : quick.length;
  const groups = [...model.groups].sort((a,b) => rank(a.key) - rank(b.key));
  return <div className="ff-discovery">
    <div className="ff-strip" aria-label="Quick filters">
      <button onClick={() => open("all")}><SlidersHorizontal size={14}/> All Filters</button>
      <button aria-pressed={sort !== "recommended"} onClick={() => open("sort")}>Sort</button>
      <button aria-pressed={price.min != null || price.max != null} onClick={() => open("price")}>Price</button>
      {groups.map(({key,label}) => <button key={key} aria-pressed={Boolean(selected[key])} onClick={() => open(key)}>{label}</button>)}
    </div>
    <div key={model.parameters().toString()}>
      {!!cards.length && <div className="ff-strip ff-photos" aria-label="Visual recommendations">
        {cards.map(item => <button key={item.value} title={item.label} onClick={() => apply(item)}>
          <img src={item.photo} alt="" loading="lazy" /><span>{item.label}</span>
        </button>)}
      </div>}
      {(related.length > 0 || prices.length > 1) && <div className="ff-strip ff-related" aria-label="Related searches">
        {prices.length > 1 && <button onClick={() => change(model.parameters(selected, {...price, max:threshold, maxExclusive:false}))}>
          Up to {formatCurrency(threshold)}</button>}
        {related.map(item => <button key={item.value} onClick={() => apply(item)}>{item.label} {item.label.toLowerCase().includes(category) ? "" : category}</button>)}
      </div>}
    </div>
    <small role="status">{results.length} {results.length === 1 ? "product" : "products"}{demo && " · Demo catalogue"}</small>
  </div>;
}
