import { useMemo, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { discovery } from "../mobileDiscovery";
import { formatCurrency } from "../../../services/cartPricing";
import "./MobileFashionDiscovery.css";

const media = "(max-width: 900px)";
const compactDesktopNavigationMedia = "(min-width: 1051px) and (max-width: 1648px)";
const narrowDesktopNavigationMedia = "(min-width: 1051px) and (max-width: 1179px)";
function subscribeToMedia(mediaQuery, listener) {
  const query = window.matchMedia(mediaQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
function subscribe(listener) {
  return subscribeToMedia(media, listener);
}
function subscribeCompactDesktopNavigation(listener) {
  return subscribeToMedia(compactDesktopNavigationMedia, listener);
}
function subscribeNarrowDesktopNavigation(listener) {
  return subscribeToMedia(narrowDesktopNavigationMedia, listener);
}
export function useMobileFashion() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(media).matches, () => false);
}
export function useCompactDesktopNavigation() {
  return useSyncExternalStore(
    subscribeCompactDesktopNavigation,
    () => window.matchMedia(compactDesktopNavigationMedia).matches,
    () => false,
  );
}
export function useNarrowDesktopNavigation() {
  return useSyncExternalStore(
    subscribeNarrowDesktopNavigation,
    () => window.matchMedia(narrowDesktopNavigationMedia).matches,
    () => false,
  );
}

const quick = [
  { label: "Brands", keys: ["brand"] },
  { label: "Price", keys: ["price"] },
  { label: "Size", keys: ["size", "waist", "shoe"] },
  { label: "Colour", keys: ["colour"] },
  { label: "Material", keys: ["material", "fabric"] },
  { label: "Fit", keys: ["fit"] },
  { label: "Pattern", keys: ["pattern"] },
  { label: "Sleeve Type", keys: ["sleeve"] },
  { label: "Discounts", keys: ["discount"] },
  { label: "Customer Ratings", keys: ["rating"] },
  { label: "Product type", keys: ["type", "subcategory", "category"] },
  { label: "Gender", keys: ["gender", "audience"] },
  { label: "Age group", keys: ["age"] },
  { label: "Local seller", keys: ["seller"] },
  { label: "Availability", keys: ["stock"] },
  { label: "Delivery", keys: ["delivery"] },
];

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

export default function MobileFashionDiscovery({
  demo, model, products, sorted, change, open, sort, clear, includeCatalogueAttributes = false,
}) {
  const {selected, price, results} = model;
  const {cards, related, store} = useMemo(
    () => discovery(model, products, includeCatalogueAttributes),
    [model, products, includeCatalogueAttributes],
  );
  const prices = [...new Set(results.map(p => Number(p.price)))].sort((a,b) => a-b);
  const threshold = prices[Math.floor((prices.length - 1) / 2)];
  const category = selected.category?.length === 1 ? selected.category[0].toLowerCase() : "";
  function apply(item, suggestion = false) {
    const params = item.params || model.parameters({...selected, [item.key]: [item.value]});
    if (suggestion) params.set("discover", item.key);
    change(params);
  }
  const groups = new Set(model.groups.map(group => group.key));
  const quickFilters = quick.flatMap(({label, keys}) => {
    if (keys[0] === "price") return [{key: "price", label}];
    const key = keys.find(value => groups.has(value));
    return key ? [{key, label}] : [];
  });
  const selectedChips = model.manual ? Object.entries(selected).flatMap(([key, values]) => values.map(value => ({
    key,
    value,
    label: `${model.labels[key] || key}: ${value}`,
  }))) : [];
  const hasFilters = selectedChips.length > 0 || price.min != null || price.max != null;
  return <div className="ff-discovery">
    <div className="ff-strip ff-quick" aria-label="Quick filters">
      <button type="button" onClick={() => open("all")}><SlidersHorizontal size={14}/>Filters</button>
      <button type="button" aria-pressed={sort !== "recommended"} onClick={() => open("sort")}>Sort</button>
      {quickFilters.map(({key,label}) => <button type="button" key={key} aria-pressed={key === "price"
        ? price.min != null || price.max != null
        : model.manual && Boolean(selected[key])} onClick={() => open(key)}>{label}</button>)}
    </div>
    {hasFilters && <div className="ff-strip ff-selected" aria-label="Selected filters">
      {selectedChips.map(({key,value,label}) => <button type="button" key={`${key}-${value}`} onClick={() => {
        const remaining = selected[key].filter(item => item !== value);
        change(model.parameters({ ...selected, [key]: remaining }));
      }}>{label}<span aria-hidden="true">×</span></button>)}
      {(price.min != null || price.max != null) && <button type="button" onClick={() => change(model.parameters(selected, {}))}>
        {price.min != null && price.max != null
          ? `${formatCurrency(price.min)}–${formatCurrency(price.max)}`
          : price.min != null ? `From ${formatCurrency(price.min)}` : `Up to ${formatCurrency(price.max)}`}
        <span aria-hidden="true">×</span>
      </button>}
      <button type="button" className="ff-clear-selected" onClick={clear}>Clear filters</button>
    </div>}
    <div key={model.parameters().toString()}>
      {!!cards.length && <div className="ff-strip ff-photos" aria-label="Visual recommendations">
        {cards.map(item => <button type="button" key={item.key + item.value} data-kind={item.key} title={item.label}
          aria-pressed={Boolean(selected[item.key]?.includes(item.value))} onClick={() => apply(item)}>
          <img src={item.photo} alt="" loading="lazy" /><span>{item.label}</span>
        </button>)}
      </div>}
      {(related.length > 0 || prices.length > 1) && <div className="ff-strip ff-related" aria-label="Related searches">
        {related.map(item => <button type="button" key={item.key + item.value} onClick={() => apply(item, true)}>{item.label} {item.label.toLowerCase().includes(category) ? "" : category}</button>)}
        {prices.length > 1 && <button type="button" onClick={() => change(model.parameters(selected, {...price, max:threshold, maxExclusive:false}))}>
          Up to {formatCurrency(threshold)}</button>}
      </div>}
      <Collection store={store} products={sorted} />
    </div>
    <small role="status">{results.length} {results.length === 1 ? "product" : "products"}{demo && " · Demo catalogue"}</small>
  </div>;
}
