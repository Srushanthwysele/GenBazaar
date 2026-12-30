import { getActiveSearchFacetChips, getSearchFacetOptions } from "../searchFacets";
import { formatCurrency } from "../../../utils/formatCurrency.js";
import { useState } from "react";

const ratings = [4, 3, 2, 1];
const discounts = [10, 20, 30, 50, 70];

export default function SearchFilters({ products, searchParams, onChange, onClear, layout = "default" }) {
  const options = getSearchFacetOptions(products);
  const chips = getActiveSearchFacetChips(searchParams, options);
  const [brandSearch, setBrandSearch] = useState("");
  const update = (key, value) => onChange((params) => {
    if (value) params.set(key, value);
    else params.delete(key);
  });
  const toggle = (key, value, checked) => onChange((params) => {
    const selected = params.getAll(key).filter((item) => item !== value);
    if (checked) selected.push(value);
    params.delete(key);
    selected.forEach((item) => params.append(key, item));
  });
  const facetGroup = (key, label, values, searchable = false) => {
    if (!values.length) return null;
    const selected = searchParams.getAll(key);
    const filteredValues = searchable
      ? values.filter((value) => value.toLocaleLowerCase().includes(brandSearch.toLocaleLowerCase()))
      : values;
    return <details className="search-facet-group" key={key}>
      <summary>{label}{selected.length > 0 && <span>{selected.length} selected</span>}</summary>
      {searchable && <input className="search-facet-search" aria-label={`Search ${label.toLocaleLowerCase()}`} placeholder={`Search ${label.toLocaleLowerCase()}`} value={brandSearch} onChange={(event) => setBrandSearch(event.target.value)} />}
      <div className="search-facet-options">
        {filteredValues.map((value) => {
          const item = typeof value === "string" ? { value, label: value } : value;
          return <label key={item.value} className="search-facet-option">
            <input type="checkbox" checked={selected.includes(item.value)} onChange={(event) => toggle(key, item.value, event.target.checked)} />
            <span>{item.label}</span>
          </label>;
        })}
      </div>
    </details>;
  };

  return (
    <section className={`search-facets${layout === "sidebar" ? " search-facets-sidebar" : ""}`} aria-label="Search filters">
      <details open={layout === "sidebar"}>
        <summary>Filter results{chips.length > 0 && <span>{chips.length} active</span>}</summary>
        <div className="search-facets-controls">
          {facetGroup("sf.category", "Category", options.categories)}
          {facetGroup("sf.subcategory", "Subcategory", options.subcategories)}
          {facetGroup("sf.productType", "Product type", options.productTypes)}
          {facetGroup("sf.brand", "Brand", options.brands, true)}
          {facetGroup("sf.collectionTier", "Collection tier", options.collectionTiers)}
          <label>Minimum price<input type="number" min="0" max={options.maximumPrice ?? undefined} inputMode="numeric" aria-label="Search minimum price" value={searchParams.get("sf.minPrice") || ""} onChange={(event) => update("sf.minPrice", event.target.value)} placeholder={options.minimumPrice == null ? "Any" : formatCurrency(options.minimumPrice)} /></label>
          <label>Maximum price<input type="number" min="0" max={options.maximumPrice ?? undefined} inputMode="numeric" aria-label="Search maximum price" value={searchParams.get("sf.maxPrice") || ""} onChange={(event) => update("sf.maxPrice", event.target.value)} placeholder={options.maximumPrice == null ? "Any" : formatCurrency(options.maximumPrice)} /></label>
          {options.hasRatings && <label>Customer rating
            <select aria-label="Filter by customer rating" value={searchParams.get("sf.rating") || ""} onChange={(event) => update("sf.rating", event.target.value)}>
              <option value="">Any rating</option>
              {ratings.map((rating) => <option key={rating} value={rating}>{rating}★ and above</option>)}
            </select>
          </label>}
          {options.hasDiscounts && <label>Discount
            <select aria-label="Filter by discount" value={searchParams.get("sf.discount") || ""} onChange={(event) => update("sf.discount", event.target.value)}>
              <option value="">Any discount</option>
              {discounts.map((discount) => <option key={discount} value={discount}>{discount}% off or more</option>)}
            </select>
          </label>}
          {options.hasAvailability && <label>Availability
            <select aria-label="Filter by availability" value={searchParams.get("sf.availability") || ""} onChange={(event) => update("sf.availability", event.target.value)}>
              <option value="">Available products</option>
              <option value="in-stock">In stock</option>
              <option value="out-of-stock">Out of stock</option>
            </select>
          </label>}
          {options.hasLocalSellers && <label className="search-facets-checkbox"><input type="checkbox" checked={searchParams.get("sf.localSeller") === "1"} onChange={(event) => update("sf.localSeller", event.target.checked ? "1" : "")} />Local sellers</label>}
          {facetGroup("sf.size", "Size", options.sizes)}
          {facetGroup("sf.color", "Colour", options.colors)}
          {facetGroup("sf.material", "Material", options.materials)}
          {facetGroup("sf.pattern", "Pattern", options.patterns)}
          {facetGroup("sf.fit", "Fit", options.fits)}
          {facetGroup("sf.occasion", "Occasion", options.occasions)}
          {facetGroup("sf.gender", "For", options.genders)}
        </div>
      </details>
      {chips.length > 0 && <div className="search-facet-chips" aria-label="Active search filters">
        {chips.map((chip) => <button key={chip.id} type="button" aria-label={`Remove ${chip.label} filter`} onClick={() => onChange((params) => {
          const remaining = params.getAll(chip.key).filter((value) => value !== chip.value);
          params.delete(chip.key);
          remaining.forEach((value) => params.append(chip.key, value));
        })}>{chip.label} <span aria-hidden="true">×</span></button>)}
        <button type="button" onClick={onClear}>Clear all filters</button>
      </div>}
    </section>
  );
}
