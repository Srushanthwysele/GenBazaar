import { useEffect, useMemo, useState } from "react";
import { formatCurrency } from "../../utils/formatCurrency.js";
import {
  FORMAL_SHIRT_CATEGORY_PATHS,
  FORMAL_SHIRT_FILTER_SECTIONS,
  MEN_FASHION_CATEGORY_PATHS,
  TOPWEAR_SUBCATEGORY_PATHS,
  getAvailableFormalShirtPrices,
  getFormalShirtFilterValues,
} from "../../modules/customer/formalShirtFilters";

const INITIAL_OPTION_LIMIT = 6;

const colorSwatches = {
  Black: "#20211f",
  White: "#fff",
  Blue: "#2876bd",
  "Navy Blue": "#172b4d",
  "Light Blue": "#9cc9e8",
  Grey: "#858b8a",
  Green: "#3d8055",
  "Olive Green": "#687344",
  Olive: "#687344",
  Classic: "#b5b39a",
  Natural: "#d8c8a9",
  Brown: "#80543b",
  Beige: "#ddc9a5",
  Pink: "#eaa9bf",
  Red: "#c33b36",
  Maroon: "#762d42",
  Purple: "#77559b",
  Yellow: "#eccb55",
  Multicolor: "linear-gradient(135deg,#d45a55 0 25%,#eac950 25% 50%,#4d8c68 50% 75%,#5f76ae 75%)",
};

function FilterSection({ section, products, selected, onToggle, selectedCount = 0, initialOpen = false }) {
  const [expanded, setExpanded] = useState(false);
  const [searchText, setSearchText] = useState("");
  const options = useMemo(() => {
    if (section.key !== "brand") return section.options || [];
    const brands = [
      ...(section.options || []),
      ...getFormalShirtFilterValues(products, "brand").map((value) => ({ value, label: value })),
    ];
    const seen = new Set();
    return brands.filter((option) => {
      const key = String(option.value).toLocaleLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [products, section]);
  const availableValues = useMemo(() => new Set(getFormalShirtFilterValues(products, section.key, section.options)
    .map((value) => String(value).toLocaleLowerCase())), [products, section.key, section.options]);
  const filteredOptions = section.searchPlaceholder
    ? options.filter((option) => option.label.toLocaleLowerCase().includes(searchText.toLocaleLowerCase()))
    : options;
  const visibleOptions = section.expandable && !expanded && !searchText.trim()
    ? filteredOptions.slice(0, INITIAL_OPTION_LIMIT)
    : filteredOptions;
  const noAvailableOptions = options.every((option) => !availableValues.has(String(option.value).toLocaleLowerCase()));

  return (
    <details className={`product-filter-section${section.key === "brand" ? " brand-filter-section" : ""}`} open={initialOpen}>
      <summary>
        <span>{section.label}</span>
        <span className="filter-section-summary-actions">
          {selectedCount > 0 && <span className="filter-section-count" aria-label={`${selectedCount} selected`}>{selectedCount}</span>}
          <span className="filter-section-chevron" aria-hidden="true">⌄</span>
        </span>
      </summary>
      <div className="filter-section-content">
        {section.searchPlaceholder && (
          <label className="brand-filter-search">
            <span className="visually-hidden">{section.searchPlaceholder}</span>
            <input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder={section.searchPlaceholder}
            />
          </label>
        )}
        {section.key === "price" ? (
          <PriceFilter {...section.props} applyButton={section.applyButton} />
        ) : (
          <>
            <div className="product-filter-options">
              {visibleOptions.map((option) => {
                const checked = selected.includes(String(option.value));
                const available = availableValues.has(String(option.value).toLocaleLowerCase());
                return (
                  <label className={`product-filter-option${!available && !checked ? " is-unavailable" : ""}`} key={option.value}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!available && !checked}
                      onChange={(event) => onToggle(section.key, String(option.value), event.target.checked)}
                    />
                    {section.key === "color" && (
                      <span
                        className="filter-color-swatch"
                        aria-hidden="true"
                        style={{ background: colorSwatches[option.label] }}
                      />
                    )}
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </div>
            {section.key === "brand" && availableValues.size === 0 && (
              <p className="filter-data-note">No brands are recorded for these products.</p>
            )}
            {noAvailableOptions && section.key !== "brand" && (
              <p className="filter-data-note">Product data for these options is not available yet.</p>
            )}
            {filteredOptions.length === 0 && options.length > 0 && section.searchPlaceholder && (
              <p className="filter-data-note">No matching options.</p>
            )}
            {section.expandable && options.length > INITIAL_OPTION_LIMIT && !searchText.trim() && (
              <button
                type="button"
                className="filter-show-more"
                aria-expanded={expanded}
                onClick={() => setExpanded((value) => !value)}
              >
                {expanded ? "SHOW LESS" : "SHOW MORE"}
              </button>
            )}
          </>
        )}
      </div>
    </details>
  );
}

function PriceFilter({ products, minPrice, maxPrice, onChange, presets, onPreset, applyButton = false }) {
  const [draftMinimum, setDraftMinimum] = useState(minPrice);
  const [draftMaximum, setDraftMaximum] = useState(maxPrice);
  const prices = getAvailableFormalShirtPrices(products);
  const floor = prices[0] ?? 0;
  const ceiling = prices[prices.length - 1] ?? 0;
  const minimum = minPrice === "" ? floor : Number(minPrice);
  const maximum = maxPrice === "" ? ceiling : Number(maxPrice);
  const setMinimum = (value) => onChange(value, Math.max(Number(value), maximum));
  const setMaximum = (value) => onChange(Math.min(minimum, Number(value)), value);
  const invalidDraftRange = draftMinimum !== "" && draftMaximum !== ""
    && Number(draftMinimum) > Number(draftMaximum);

  useEffect(() => {
    setDraftMinimum(minPrice);
    setDraftMaximum(maxPrice);
  }, [minPrice, maxPrice]);

  return (
    <div className="price-filter-content">
      {applyButton ? (
        <div className="price-custom-controls">
          <div className="price-selectors">
            <label>
              <span>Minimum price</span>
              <input
                type="number"
                min="0"
                inputMode="numeric"
                aria-label="Minimum price"
                value={draftMinimum}
                placeholder="Any"
                disabled={!prices.length}
                onChange={(event) => setDraftMinimum(event.target.value)}
              />
            </label>
            <label>
              <span>Maximum price</span>
              <input
                type="number"
                min="0"
                inputMode="numeric"
                aria-label="Maximum price"
                value={draftMaximum}
                placeholder="Any"
                disabled={!prices.length}
                onChange={(event) => setDraftMaximum(event.target.value)}
              />
            </label>
          </div>
          {invalidDraftRange && <p className="filter-data-note" role="alert">Minimum price must not exceed maximum price.</p>}
          <button
            type="button"
            className="price-apply-button"
            disabled={!prices.length || invalidDraftRange}
            onClick={() => onChange(draftMinimum, draftMaximum)}
          >
            Apply price range
          </button>
        </div>
      ) : (
        <div className="price-selectors">
          <label>
            <span>Min</span>
            <select
              aria-label="Minimum price"
              value={minPrice}
              disabled={!prices.length}
              onChange={(event) => {
                const nextMinimum = event.target.value;
                const nextMaximum = maxPrice !== "" && nextMinimum !== "" && Number(maxPrice) < Number(nextMinimum)
                  ? nextMinimum
                  : maxPrice;
                onChange(nextMinimum, nextMaximum);
              }}
            >
              <option value="">Any</option>
              {prices.map((price) => <option value={price} key={price}>{formatCurrency(price)}</option>)}
            </select>
          </label>
          <span aria-hidden="true">–</span>
          <label>
            <span>Max</span>
            <select
              aria-label="Maximum price"
              value={maxPrice}
              disabled={!prices.length}
              onChange={(event) => {
                const nextMaximum = event.target.value;
                const nextMinimum = minPrice !== "" && nextMaximum !== "" && Number(minPrice) > Number(nextMaximum)
                  ? nextMaximum
                  : minPrice;
                onChange(nextMinimum, nextMaximum);
              }}
            >
              <option value="">Any</option>
              {prices.map((price) => <option value={price} key={price}>{formatCurrency(price)}</option>)}
            </select>
          </label>
        </div>
      )}
      {!applyButton && prices.length > 0 ? (
        <div className="price-range-controls">
          <label>
            <span className="visually-hidden">Minimum price slider</span>
            <input type="range" min={floor} max={ceiling} step="1" value={minimum} onChange={(event) => setMinimum(event.target.value)} />
          </label>
          <label>
            <span className="visually-hidden">Maximum price slider</span>
            <input type="range" min={floor} max={ceiling} step="1" value={maximum} onChange={(event) => setMaximum(event.target.value)} />
          </label>
          <div className="price-range-labels"><span>{formatCurrency(floor)}</span><span>{formatCurrency(ceiling)}</span></div>
        </div>
      ) : !prices.length ? <p className="filter-data-note">No product prices are available.</p> : null}
      <div className="price-presets" aria-label="Preset price ranges">
        {presets.map((preset) => (
          <button
            type="button"
            key={preset.value}
            aria-pressed={preset.selected}
            disabled={preset.available === false}
            onClick={() => onPreset(preset.value)}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function CategoryHierarchy({ selectedPath, onSelect }) {
  const categories = [
    ...FORMAL_SHIRT_CATEGORY_PATHS.map((category, index) => ({
      ...category,
      depth: index === 0 ? 0 : index < 3 ? index : index < 4 ? 3 : 4,
    })),
    ...TOPWEAR_SUBCATEGORY_PATHS.filter((item) => item.value !== "formal-shirts").map((category) => ({
      ...category,
      depth: 4,
    })),
    ...MEN_FASHION_CATEGORY_PATHS.map((category) => ({ ...category, depth: 2 })),
  ];
  return (
    <details className="product-filter-section category-hierarchy" open>
      <summary>
        <span>CATEGORIES</span>
        <span className="filter-section-chevron" aria-hidden="true">⌄</span>
      </summary>
      <nav className="category-hierarchy-links" aria-label="Men's apparel categories">
        {categories.map((category) => (
          <button
            type="button"
            key={category.value}
            className={`${category.depth ? "is-nested" : ""}${category.depth > 2 ? " is-deep-nested" : ""}${selectedPath === category.value ? " is-selected" : ""}`}
            aria-current={selectedPath === category.value ? "page" : undefined}
            onClick={() => onSelect(category.value)}
          >
            <span>{category.label}</span>
          </button>
        ))}
      </nav>
    </details>
  );
}

export default function ProductFilters({
  products,
  filters,
  onToggle,
  onClearAll,
  onPriceChange,
  onPricePreset,
  pricePresets,
  categoryPath,
  onCategoryPathChange,
  showFormalFilters,
  showCategoryHierarchy = true,
  filterSections = FORMAL_SHIRT_FILTER_SECTIONS,
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  useEffect(() => {
    if (!filtersOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [filtersOpen]);
  const priceProps = {
    products,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    onChange: onPriceChange,
    presets: pricePresets,
    onPreset: onPricePreset,
  };
  const sections = filterSections.some((section) => section.key === "brand")
    || filterSections.some((section) => section.key === "price")
    ? filterSections.map((section) => section.key === "price" ? { ...section, props: priceProps } : section)
    : [
      ...filterSections.slice(0, 2).map((section) => (
        section.key === "fabric" ? { ...section, expandable: true } : section
      )),
      { key: "brand", label: "BRAND", options: [] },
      ...filterSections.slice(2, 6),
      { key: "price", label: "PRICE", props: priceProps },
      ...filterSections.slice(6).map((section) => (
        section.key === "collar" ? { ...section, expandable: true } : section
      )),
    ];

  return (
    <aside className={`shop-filters formal-shirt-filters${filtersOpen ? " is-open" : ""}`}>
      <button
        type="button"
        className="formal-filters-mobile-trigger"
        aria-expanded={filtersOpen}
        onClick={() => setFiltersOpen(true)}
      >
        <span>Filters</span><span aria-hidden="true">☷</span>
      </button>
      {filtersOpen && <button type="button" className="formal-filters-backdrop" aria-label="Close filters" onClick={() => setFiltersOpen(false)} />}
      <div className="formal-filter-panel">
        <header className="formal-filter-header">
          <h2>Filters</h2>
          <div className="formal-filter-header-actions">
            <button type="button" className="formal-filter-clear" onClick={onClearAll}>Clear All</button>
            <button type="button" className="formal-filter-close" aria-label="Close filters" onClick={() => setFiltersOpen(false)}>×</button>
          </div>
        </header>
        <div className="formal-filter-scroll">
          {showCategoryHierarchy && (
            <CategoryHierarchy selectedPath={categoryPath} onSelect={(path) => {
              onCategoryPathChange(path);
              setFiltersOpen(false);
            }} />
          )}
          {showFormalFilters && sections.map((section) => {
            const selectedCount = section.key === "price"
              ? Number(Boolean(filters.pricePreset || filters.minPrice || filters.maxPrice))
              : (filters[section.key] || []).length;
            return (
              <FilterSection
                key={section.key}
                section={section}
                products={products}
                selected={filters[section.key] || []}
                selectedCount={selectedCount}
                onToggle={onToggle}
                initialOpen={section.key === "occasion"}
              />
            );
          })}
        </div>
        <footer className="formal-filter-footer">
          <button type="button" className="formal-filter-clear" onClick={onClearAll}>Clear All</button>
          <button type="button" className="formal-filter-apply" onClick={() => setFiltersOpen(false)}>Apply Filters</button>
        </footer>
      </div>
    </aside>
  );
}