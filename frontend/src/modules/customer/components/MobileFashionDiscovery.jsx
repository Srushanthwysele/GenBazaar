import { useMemo, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { discovery } from "../mobileDiscovery";
import { formatCurrency } from "../../../services/cartPricing";
import "./MobileFashionDiscovery.css";

const media = "(max-width: 900px)";
function subscribe(listener) {
  const query = window.matchMedia(media);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
export function useMobileFashion() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(media).matches, () => false);
}

const quick = {
  brand: "Brand", size: "Size", waist: "Waist", shoe: "Size", colour: "Colour",
  fabric: "Fabric", material: "Material", fit: "Fit", seller: "Seller", gender: "Gender",
  age: "Age", sleeve: "Sleeve", pattern: "Pattern", occasion: "Occasion", discount: "Discount",
  rating: "Rating", delivery: "Delivery",
};

function Collection({ products, store }) {
  if (store?.length !== 1) return null;
  const items = products.filter(product => product.image).slice(0,10);
  if (items.length < 3) return null;
  return <div className="ff-strip ff-collection" aria-label={store[0] + " collection"}>
    {items.map(product => <Link key={product.id} to={"/product/" + encodeURIComponent(product.id)}>
      <img src={product.image} alt="" loading="lazy" />
      <span>{product.name}</span>
      <strong>{formatCurrency(product.price)}</strong>
    </Link>)}
  </div>;
}

export default function MobileFashionDiscovery({ demo, model, products, sorted, change, open, sort }) {
  const {selected, price, results} = model;
  const {cards, related, store} = useMemo(() => discovery(model, products), [model, products]);
  const prices = [...new Set(results.map(p => Number(p.price)))].sort((a,b) => a-b);
  const threshold = prices[Math.floor((prices.length - 1) / 2)];
  const category = selected.category?.length === 1 ? selected.category[0].toLowerCase() : "";
  function apply(item, suggestion = false) {
    const params = item.params || model.parameters({...selected, [item.key]: [item.value]});
    if (suggestion) params.set("discover", item.key);
    change(params);
  }
  const groups = new Set(model.groups.map(group => group.key));
  const filters = { ...quick };
  if (!groups.has("gender") && groups.has("audience")) filters.audience = "Gender";
  if (groups.has("shoe") && groups.has("size")) filters.shoe = "Shoes";
  return <div className="ff-discovery">
    <div className="ff-strip ff-quick" aria-label="Quick filters">
      <button onClick={() => open("all")}><SlidersHorizontal size={14}/>Filters</button>
      <button aria-pressed={price.min != null || price.max != null} onClick={() => open("price")}>Price</button>
      {Object.entries(filters).map(([key,label]) => groups.has(key) &&
        <button key={key} aria-pressed={Boolean(selected[key])} onClick={() => open(key)}>{label}</button>)}
      <button aria-pressed={sort !== "recommended"} onClick={() => open("sort")}>Sort</button>
    </div>
    <div key={model.parameters().toString()}>
      {!!cards.length && <div className="ff-strip ff-photos" aria-label="Visual recommendations">
        {cards.map(item => <button key={item.key + item.value} data-kind={item.key} title={item.label} onClick={() => apply(item)}>
          <img src={item.photo} alt="" loading="lazy" /><span>{item.label}</span>
        </button>)}
      </div>}
      {(related.length > 0 || prices.length > 1) && <div className="ff-strip ff-related" aria-label="Related searches">
        {related.map(item => <button key={item.value} onClick={() => apply(item, true)}>{item.label} {item.label.toLowerCase().includes(category) ? "" : category}</button>)}
        {prices.length > 1 && <button onClick={() => change(model.parameters(selected, {...price, max:threshold, maxExclusive:false}))}>
          Up to {formatCurrency(threshold)}</button>}
      </div>}
      <Collection store={store} products={sorted} />
    </div>
    <small role="status">{results.length} {results.length === 1 ? "product" : "products"}{demo && " · Demo catalogue"}</small>
  </div>;
}
