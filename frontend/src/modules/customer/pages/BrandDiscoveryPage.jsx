import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import SearchFilters from "../components/SearchFilters";
import { FeaturedProductCard } from "../components/FeaturedProducts";
import {
  COLLECTION_TIERS,
  getCatalogueBrands,
  getProductCollectionTier,
  normalizeBrandName,
} from "../catalogueCollections";
import { matchesSearchFacets } from "../searchFacets";
import { matchesSearchQuery, parsePriceSearchQuery } from "../smartSearch";
import "./BrandDiscoveryPage.css";

const PAGE_SIZE = 24;

export default function BrandDiscoveryPage({
  mode = "directory",
  products = [],
  demoProducts = [],
  catalogueStatus = "success",
  onAdd,
  wishlist = [],
  onToggleWishlist,
}) {
  const { brandSlug: routeSlug = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [brandQuery, setBrandQuery] = useState("");
  const [directoryCategory, setDirectoryCategory] = useState("");
  const [directoryTier, setDirectoryTier] = useState("");
  const [directoryInitial, setDirectoryInitial] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const isDemo = catalogueStatus === "demo";
  const displayProducts = useMemo(
    () => isDemo
      ? demoProducts.filter((product) => product?.isDemoCollectionListing)
      : products.filter((product) => !product?.isDemoListing),
    [demoProducts, isDemo, products],
  );
  const brands = useMemo(
    () => getCatalogueBrands(displayProducts, { includeDemoCollectionListings: isDemo }),
    [displayProducts, isDemo],
  );
  const brand = mode === "brand"
    ? brands.find((item) => item.slug === routeSlug)
    : null;
  const tier = mode === "premium" ? COLLECTION_TIERS.PREMIUM
    : mode === "luxe" ? COLLECTION_TIERS.LUXURY : "";
  const heading = mode === "premium" ? "Premium collection"
    : mode === "luxe" ? "Luxe collection"
      : mode === "brand" ? brand?.name || "Brand not found"
        : "Shop by brand";

  const baseProducts = useMemo(() => {
    if (mode === "brand") {
      return brand
        ? displayProducts.filter((product) => normalizeBrandName(product?.brand) === normalizeBrandName(brand.name))
        : [];
    }
    if (tier) {
      return displayProducts.filter((product) => getProductCollectionTier(product) === tier);
    }
    return [];
  }, [brand, displayProducts, mode, tier]);

  const categoryTiles = useMemo(() => {
    const categories = new Map();
    for (const product of baseProducts) {
      if (!product?.category || !product?.categoryId) continue;
      if (!categories.has(product.categoryId)) {
        categories.set(product.categoryId, {
          name: product.category,
          value: String(product.categoryId),
          image: product.image,
        });
      }
    }
    return [...categories.values()].sort((left, right) => left.name.localeCompare(right.name));
  }, [baseProducts]);

  const filteredProducts = useMemo(() => {
    const queryIntent = parsePriceSearchQuery(searchParams.get("q") || "");
    const matching = baseProducts.filter((product) => matchesSearchFacets(product, searchParams)
      && (!queryIntent.productQuery || matchesSearchQuery(queryIntent, product)));
    const sort = searchParams.get("sort") || "recommended";
    if (sort === "price-low") matching.sort((left, right) => Number(left.price) - Number(right.price));
    else if (sort === "price-high") matching.sort((left, right) => Number(right.price) - Number(left.price));
    else if (sort === "rating") matching.sort((left, right) => Number(right.rating) - Number(left.rating));
    else if (sort === "newest") matching.sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0));
    return matching;
  }, [baseProducts, searchParams]);

  const directoryCategories = useMemo(() => [...new Map(displayProducts
    .filter((product) => product?.category)
    .map((product) => [String(product.categoryId || product.category), {
      value: String(product.categoryId || product.category),
      label: product.category,
    }])).values()].sort((left, right) => left.label.localeCompare(right.label)), [displayProducts]);
  const brandInitials = useMemo(() => [...new Set(brands
    .map((item) => item.name.slice(0, 1).toLocaleUpperCase())
    .filter(Boolean))].sort((left, right) => left.localeCompare(right)), [brands]);
  const visibleBrands = useMemo(() => {
    const query = normalizeBrandName(brandQuery);
    return brands.filter((item) => (
      (!query || normalizeBrandName(item.name).includes(query))
      && (!directoryInitial || item.name.slice(0, 1).toLocaleUpperCase() === directoryInitial)
      && (!directoryCategory || item.products.some((product) => String(product.categoryId || product.category) === directoryCategory))
      && (!directoryTier || item.products.some((product) => getProductCollectionTier(product) === directoryTier))
    ));
  }, [brandQuery, brands, directoryCategory, directoryInitial, directoryTier]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [mode, routeSlug, searchParams]);

  function updateSearchParams(updater) {
    const next = new URLSearchParams(searchParams);
    updater(next);
    setSearchParams(next);
  }

  function toggleCategory(value) {
    updateSearchParams((params) => {
      const selected = params.getAll("sf.category").filter((item) => item !== value);
      if (!params.getAll("sf.category").includes(value)) selected.push(value);
      params.delete("sf.category");
      selected.forEach((item) => params.append("sf.category", item));
    });
  }

  function clearFilters() {
    updateSearchParams((params) => {
      [...params.keys()].filter((key) => key.startsWith("sf.")).forEach((key) => params.delete(key));
    });
  }

  if (mode === "directory") {
    return <main className="inner-page brand-discovery-page">
      <header className="brand-discovery-heading">
        <span className="eyebrow">DailyMrt catalogue</span>
        <h1>{heading}</h1>
        <p>Browse seller-listed brand names. Listings do not indicate an official brand partnership or product authenticity verification.</p>
        {isDemo && <p className="brand-demo-notice">Sample collection labels for local demonstration only. Brands and inventory shown here are fictional demo listings.</p>}
        <div className="brand-directory-controls">
          <label className="brand-directory-search">
            <Search size={18} aria-hidden="true" />
            <input value={brandQuery} onChange={(event) => setBrandQuery(event.target.value)} placeholder="Search listed brands" aria-label="Search listed brands" />
          </label>
          <label>Category
            <select aria-label="Filter brands by category" value={directoryCategory} onChange={(event) => setDirectoryCategory(event.target.value)}>
              <option value="">All categories</option>
              {directoryCategories.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}
            </select>
          </label>
          <label>Collection
            <select aria-label="Filter brands by collection" value={directoryTier} onChange={(event) => setDirectoryTier(event.target.value)}>
              <option value="">All collections</option>
              {brands.some((item) => item.products.some((product) => getProductCollectionTier(product) === COLLECTION_TIERS.PREMIUM)) && <option value={COLLECTION_TIERS.PREMIUM}>Premium</option>}
              {brands.some((item) => item.products.some((product) => getProductCollectionTier(product) === COLLECTION_TIERS.LUXURY)) && <option value={COLLECTION_TIERS.LUXURY}>Luxury</option>}
            </select>
          </label>
          {(brandQuery || directoryCategory || directoryTier || directoryInitial) && <button className="button secondary" type="button" onClick={() => {
            setBrandQuery("");
            setDirectoryCategory("");
            setDirectoryTier("");
            setDirectoryInitial("");
          }}>Clear filters</button>}
        </div>
        {brandInitials.length > 1 && <nav className="brand-directory-letters" aria-label="Filter brands alphabetically">
          <button type="button" className={!directoryInitial ? "is-active" : ""} aria-pressed={!directoryInitial} onClick={() => setDirectoryInitial("")}>All</button>
          {brandInitials.map((initial) => <button key={initial} type="button" className={directoryInitial === initial ? "is-active" : ""} aria-pressed={directoryInitial === initial} onClick={() => setDirectoryInitial(initial)}>{initial}</button>)}
        </nav>}
      </header>
      {visibleBrands.length ? <div className="brand-directory-grid">
        {visibleBrands.map((item) => {
          const sampleCollection = item.products.some((product) => product.isDemoCollectionListing);
          const categoryNames = [...new Set(item.products.map((product) => product.category).filter(Boolean))].slice(0, 2);
          return <Link key={item.slug} to={`/brand/${encodeURIComponent(item.slug)}`} className="brand-directory-card">
            {item.logo
              ? <img src={item.logo} alt={`${item.name} logo`} loading="lazy" />
              : <span className="brand-directory-image-placeholder" aria-hidden="true">{item.name.slice(0, 1)}</span>}
            <span><strong>{item.name}</strong><small>{sampleCollection ? "Demo sample · " : ""}{item.products.length} {item.products.length === 1 ? "product" : "products"}</small>{categoryNames.length > 0 && <small>{categoryNames.join(" · ")}</small>}</span>
          </Link>;
        })}
      </div> : <div className="brand-discovery-empty">
        <h2>{brandQuery ? "No matching listed brands" : "No listed brands yet"}</h2>
        <p>{brandQuery ? "Try a different brand name." : isDemo ? "No eligible sample catalogue products are available for brand demonstrations." : "Brands will appear here as live catalogue products include brand information."}</p>
        <Link to="/shop" className="button secondary">Browse all products</Link>
      </div>}
    </main>;
  }

  return <main className="inner-page brand-discovery-page">
    <header className="brand-discovery-heading">
      <span className="eyebrow">{isDemo ? "Local sample collection" : tier ? "Admin-classified collection" : "Catalogue brand"}</span>
      <h1>{heading}</h1>
      {isDemo
        ? <p className="brand-demo-notice">Demonstration listings use existing sample product assets and fictional DailyMrt Demo labels. They are separate from live inventory and make no claim of designer origin, brand partnership or authenticity.</p>
        : mode === "brand" && brand
          ? <p>Products listed under this brand name. DailyMrt does not currently have independent brand verification or authenticity data.</p>
          : tier
            ? <p>Products appear here only after an administrator assigns this collection tier. A collection label is not an authenticity guarantee.</p>
            : <p>This brand is not present in the current live catalogue.</p>}
      {categoryTiles.length > 0 && <nav className="brand-category-tiles" aria-label="Browse collection categories">
        {categoryTiles.map((category) => <button
          key={category.value}
          type="button"
          className={searchParams.getAll("sf.category").includes(category.value) ? "is-active" : ""}
          aria-pressed={searchParams.getAll("sf.category").includes(category.value)}
          onClick={() => toggleCategory(category.value)}
        >
          {category.image && <img src={category.image} alt="" loading="lazy" />}
          <span>{category.name}</span>
        </button>)}
      </nav>}
    </header>

    {brand || tier ? <>
      <div className="brand-discovery-results-layout">
        <aside className="brand-discovery-filter-column">
          <SearchFilters
            products={baseProducts}
            searchParams={searchParams}
            layout="sidebar"
            onChange={(updater) => updateSearchParams(updater)}
            onClear={clearFilters}
          />
        </aside>
        <section className="brand-discovery-result-list" aria-label={`${heading} products`}>
          <div className="brand-discovery-toolbar">
            <p>{filteredProducts.length} {filteredProducts.length === 1 ? "product" : "products"}{isDemo ? " · demo" : ""}</p>
            <label>Sort by
              <select value={searchParams.get("sort") || "recommended"} onChange={(event) => updateSearchParams((params) => {
                if (event.target.value === "recommended") params.delete("sort");
                else params.set("sort", event.target.value);
              })}>
                <option value="recommended">Recommended</option>
                <option value="newest">Newest</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="rating">Customer rating</option>
              </select>
            </label>
          </div>
          {filteredProducts.length ? <>
            <div className="featured-products-grid brand-discovery-products">
              {filteredProducts.slice(0, visibleCount).map((product) => <FeaturedProductCard
                key={`${product.id}-${product.collectionTier || ""}`}
                product={product}
                onAdd={onAdd}
                isWishlisted={wishlist.some((id) => String(id) === String(product.id))}
                onToggleWishlist={onToggleWishlist}
              />)}
            </div>
            {visibleCount < filteredProducts.length && <button className="button secondary brand-load-more" type="button" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>Load more products</button>}
          </> : <div className="brand-discovery-empty">
            <h2>{baseProducts.length ? "No products match these filters" : "No products in this collection yet"}</h2>
            <p>{baseProducts.length
              ? "Adjust or clear the selected filters."
              : isDemo
                ? "There are no eligible sample products for this collection category."
                : tier ? "This collection will fill as admins classify live catalogue products." : "There are no current catalogue products listed under this brand."}</p>
            {(searchParams.toString()) && <button type="button" className="button secondary" onClick={clearFilters}>Clear filters</button>}
          </div>}
        </section>
      </div>
    </> : <div className="brand-discovery-empty"><h2>Brand unavailable</h2><p>We could not find this brand in the current catalogue.</p><Link to="/brands" className="button secondary">Browse brands</Link></div>}
  </main>;
}
