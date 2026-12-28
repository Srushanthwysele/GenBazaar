import MobileFashionDiscovery, { useMobileFashion } from "./MobileFashionDiscovery";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { formatCurrency as money } from "../../../services/cartPricing";
import { swatches } from "../fashionFilters";
import "./FashionFilters.css";

function PriceFilter({ model, change }) {
  const { price, ceiling } = model;
  const [low, setLow] = useState(price.min ?? "");
  const [high, setHigh] = useState(price.max ?? "");
  const invalid = high !== "" && Number(low) > Number(high);
  function apply(event) {
    event.preventDefault();
    if (!invalid) change(model.parameters(model.selected, {
      min: low === "" ? null : Number(low), max: high === "" ? null : Number(high),
      minExclusive: low === price.min && price.minExclusive,
      maxExclusive: high === price.max && price.maxExclusive,
    }));
  }
  return <details open>
    <summary>Price</summary>
    <form className="ff-price" onSubmit={apply}>
      <label>Min ₹<input type="number" min="0" inputMode="numeric" placeholder="0" value={low} onChange={e => setLow(e.target.value)} /></label>
      <label>Max ₹<input type="number" min="0" inputMode="numeric" placeholder={ceiling} value={high} onChange={e => setHigh(e.target.value)} /></label>
      <input type="range" aria-label="Minimum price" min="0" max={ceiling} value={low === "" ? 0 : low}
        onChange={e => setLow(e.target.value)} onPointerUp={apply} onKeyUp={event => {
          if (event.key.startsWith("Arrow") || ["Home","End","PageUp","PageDown"].includes(event.key)) apply(event);
        }} />
      <input type="range" aria-label="Maximum price" min="0" max={ceiling} value={high === "" ? ceiling : high}
        onChange={e => setHigh(e.target.value)} onPointerUp={apply} onKeyUp={event => {
          if (event.key.startsWith("Arrow") || ["Home","End","PageUp","PageDown"].includes(event.key)) apply(event);
        }} />
      {invalid && <small role="alert">Minimum exceeds maximum.</small>}
      <button type="button" onClick={() => { setLow(""); setHigh(""); change(model.parameters(model.selected, {})); }}>Reset</button>
      <button disabled={invalid} type="submit">Apply</button>
    </form>
  </details>;
}

function Section({ focused, group, model, change }) {
  const { key, label, options } = group;
  const selected = model.selected[key] || [];
  const sizes = ["size","shoe","waist","chest"].includes(key);
  const [expanded, setExpanded] = useState(false);
  const limit = sizes ? 8 : 5;
  const visible = expanded ? options : options.filter(({value}, index) => index < limit || selected.includes(value));
  function update(list) {
    change(model.parameters({ ...model.selected, [key]: list }));
  }
  return <details open={focused || sizes || ["fabric","material","colour","type"].includes(key)}>
    <summary>{label}{selected.length > 0 && <small>{selected.length}</small>}</summary>
    {selected.length > 0 && <button type="button" className="ff-reset" onClick={() => update([])}>Reset {label.toLowerCase()}</button>}
    <div className={sizes ? "ff-sizes" : "ff-options"}>
      {visible.map(({value,count}) => {
        const checked = selected.includes(value);
        const toggle = () => update(checked ? selected.filter(v => v !== value) : [...selected,value]);
        return sizes ? <button type="button" key={value} aria-pressed={checked} onClick={toggle}>{value} <small>({count})</small></button>
          : <label key={value}>
            <input type="checkbox" checked={checked} onChange={toggle} />
            {key === "colour" && <i style={{backgroundColor: swatches[value.toLowerCase()] || value}} />}
            <span>{value}</span><small>{count}</small>
          </label>;
      })}
    </div>
    {(expanded || visible.length < options.length) && <button type="button" className="ff-expand"
      aria-expanded={expanded} aria-label={(expanded ? "See less " : "See more ") + label}
      onClick={() => setExpanded(!expanded)}>
      {expanded ? "See less" : "See more (" + (options.length - visible.length) + ")"}
    </button>}
  </details>;
}

export function FashionControls({ demo, sort, model, products, sorted, change, clear, mobileOnly = false, includeCatalogueAttributes = false }) {
  const compact = useMobileFashion();
  const drawer = useRef(null);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const close = () => drawer.current?.close();
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);
  function open(key) {
    setMobile(key);
    drawer.current.showModal();
  }
  const content = <>
    <div className="ff-title"><strong>Filters</strong><button type="button" onClick={() => { if (mobile) drawer.current.close(); clear(); }}>Clear all</button>
      {mobile && <button type="button" aria-label="Close filters" onClick={() => drawer.current.close()}><X size={18} /></button>}
    </div>
    <div className="ff-body">
      {mobile === "sort" && <SortOptions model={model} sort={sort} setSort={value => {
        const params = model.parameters();
        params.set("sort", value);
        change(params);
        drawer.current.close();
      }} />}
      {(!mobile || mobile === "all" || mobile === "price") && <PriceFilter key={JSON.stringify(model.price)} model={model} change={change} />}
      {model.groups.filter(group => !mobile || mobile === "all" || mobile === group.key).map(group => <Section focused={mobile === group.key} key={group.key} group={group} model={model} change={change} />)}
    </div>
    {mobile && <button type="button" className="ff-show" onClick={() => drawer.current.close()}>Show results ({model.results.length})</button>}
  </>;
  return <>
    {!mobileOnly && <aside aria-label="Fashion filters" className="ff-panel ff-side">{!mobile && content}</aside>}
    {compact && <MobileFashionDiscovery demo={demo} model={model} products={products} sorted={sorted} change={change}
      open={open} sort={sort} clear={clear} includeCatalogueAttributes={includeCatalogueAttributes} />}
    <dialog className="ff-panel ff-drawer" aria-label="Fashion filters" ref={drawer} onClose={() => setMobile(false)}>{mobile && content}</dialog>
  </>;
}

export function FashionSummary({ model, change, clear, heading, sort, setSort }) {
  const { selected, price, labels } = model;
  const chips = Object.entries(selected).flatMap(([key,list]) => list.map(value => ({
    label: labels[key] + ": " + value,
    remove: () => change(model.parameters({ ...selected, [key]: list.filter(item => item !== value) })),
  })));
  for (const bound of ["min","max"]) {
    if (price[bound] == null) continue;
    const exclusive = price[bound + "Exclusive"];
    const text = bound === "min" ? (exclusive ? "Above " : "From ") : (exclusive ? "Under " : "Up to ");
    const range = { ...price };
    delete range[bound];
    delete range[bound + "Exclusive"];
    chips.push({ label: text + money(price[bound]), remove: () => change(model.parameters(selected, range)) });
  }
  return <>
    <div className="ff-heading">
      <h1>{heading}</h1>
      <span role="status">{model.results.length} {model.results.length === 1 ? "product" : "products"}</span>
      <SortOptions model={model} sort={sort} setSort={setSort} />
    </div>
    {chips.length > 0 && <div className="ff-chips" aria-label="Applied filters">
      {chips.map(({label,remove}) => <button key={label} type="button" aria-label={"Remove " + label} onClick={remove}>{label}<X size={14} /></button>)}
      <button type="button" onClick={clear}>Clear all</button>
    </div>}
  </>;
}

function SortOptions({model, sort, setSort}) {
  return <label>Sort <select aria-label="Sort products" value={sort} onChange={e => setSort(e.target.value)}>
        <option value="recommended">Recommended</option>
        <option value="price-low">Price low to high</option>
        <option value="price-high">Price high to low</option>
        {model.groups.some(g => g.key === "rating") && <option value="rating">Customer rating</option>}
        {model.groups.some(g => g.key === "discount") && <option value="discount">Best discount</option>}
        {model.results.some(p => p.createdAt || p.listedAt || p.created_at || p.listed_at) && <option value="newest">Newest first</option>}
      </select></label>;
}
