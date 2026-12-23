import { getActiveSearchFacetChips, getSearchFacetOptions } from "../searchFacets";

const ratings = [4, 3, 2, 1];
const discounts = [10, 20, 30, 50, 70];

export default function SearchFilters({ products, searchParams, onChange, onClear }) {
  const options = getSearchFacetOptions(products);
  const chips = getActiveSearchFacetChips(searchParams, options);
  const update = (key, value) => onChange((params) => {
    if (value) params.set(key, value);
    else params.delete(key);
  });

  return (
    <section className="search-facets" aria-label="Search filters">
      <details>
        <summary>Filter results{chips.length > 0 && <span>{chips.length} active</span>}</summary>
        <div className="search-facets-controls">
          {options.categories.length > 1 && <label>Category
            <select aria-label="Filter by category" value={searchParams.get("sf.category") || ""} onChange={(event) => update("sf.category", event.target.value)}>
              <option value="">All categories</option>
              {options.categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>}
          {options.subcategories.length > 1 && <label>Subcategory
            <select aria-label="Filter by subcategory" value={searchParams.get("sf.subcategory") || ""} onChange={(event) => update("sf.subcategory", event.target.value)}>
              <option value="">All subcategories</option>
              {options.subcategories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>}
          {options.brands.length > 0 && <label>Brand
            <select aria-label="Filter by brand" value={searchParams.get("sf.brand") || ""} onChange={(event) => update("sf.brand", event.target.value)}>
              <option value="">All brands</option>
              {options.brands.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>}
          <label>Minimum price<input type="number" min="0" inputMode="numeric" aria-label="Search minimum price" value={searchParams.get("sf.minPrice") || ""} onChange={(event) => update("sf.minPrice", event.target.value)} placeholder="Any" /></label>
          <label>Maximum price<input type="number" min="0" inputMode="numeric" aria-label="Search maximum price" value={searchParams.get("sf.maxPrice") || ""} onChange={(event) => update("sf.maxPrice", event.target.value)} placeholder="Any" /></label>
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
          {options.sizes.length > 0 && <label>Size
            <select aria-label="Filter by size" value={searchParams.get("sf.size") || ""} onChange={(event) => update("sf.size", event.target.value)}>
              <option value="">All sizes</option>
              {options.sizes.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>}
          {options.colors.length > 0 && <label>Colour
            <select aria-label="Filter by colour" value={searchParams.get("sf.color") || ""} onChange={(event) => update("sf.color", event.target.value)}>
              <option value="">All colours</option>
              {options.colors.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>}
        </div>
      </details>
      {chips.length > 0 && <div className="search-facet-chips" aria-label="Active search filters">
        {chips.map((chip) => <button key={chip.key} type="button" aria-label={`Remove ${chip.label} filter`} onClick={() => update(chip.key, "")}>{chip.label} <span aria-hidden="true">×</span></button>)}
        <button type="button" onClick={onClear}>Clear all filters</button>
      </div>}
    </section>
  );
}
