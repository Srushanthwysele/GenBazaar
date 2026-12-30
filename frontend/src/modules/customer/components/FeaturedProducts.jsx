import { productColors, productSizes } from "../productSizes";
import { fashionRow, swatches } from "../fashionFilters";
import { formatCurrency } from "../../../utils/formatCurrency.js";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import RatingStars from "./RatingStars";
import { FEATURED_SELLER_DETAILS } from "../businessCatalog";
import { HEALTHCARE_CATEGORY_NAME, HEALTHCARE_DEMO_PRODUCTS } from "../healthcareCatalog";
import { getDemoProductCategoryFallbackImagePath } from "../demoProductCatalog.js";
import { MarketplaceDemoContext } from "../../../marketplaceContext";
import { getEstimatedDeliveryDate, getMockDeliveryDetails } from "../../../services/cartPricing";
import VirtualTryOn from "./VirtualTryOn";
import { getProductCollectionTier } from "../catalogueCollections";

const demoCatalog = [
  ["Mobiles", [["Smartphone", 14999, 17999], ["Mobile power bank", 999, 1299], ["Mobile charger", 699, 899], ["Phone case", 299, 499]]],
  ["Electronics", [["Wireless headphones", 799, 1499], ["Bluetooth speaker", 1299, 1999], ["Smartwatch", 1799, 2499], ["Wireless earbuds", 999, 1499]]],
  ["Fashion - Men", [["Men's cotton shirt", 699, 999], ["Men's jeans", 1199, 1799], ["Men's T-shirt", 399, 699], ["Men's kurta", 899, 1299]]],
  ["Fashion - Women", [["Silk saree", 2499, 3499], ["Women's kurti", 799, 1199], ["Women's salwar suit", 1599, 2299], ["Women's dress", 1299, 1899]]],
  ["Kids & Baby", [["Baby clothing set", 699, 999], ["Kids school bag", 799, 1199], ["Baby care kit", 599, 899], ["Kidswear set", 999, 1499]]],
  ["Home & Furniture", [["Wooden chair", 3499, 4499], ["Table lamp", 1299, 1799], ["Cushion set", 899, 1299], ["Wall clock", 999, 1499]]],
  ["Kitchen", [["Pressure cooker", 1499, 1899], ["Cookware set", 2499, 2999], ["Mixer grinder", 3299, 3999], ["Stainless steel utensils", 899, 1099]]],
  ["Beauty & Personal Care", [["Gentle face wash", 299, 449], ["Skincare kit", 999, 1499], ["Herbal shampoo", 349, 499], ["Makeup kit", 1199, 1799]]],
  ["Grocery & Essentials", [["Organic rice", 899, 1199], ["Indian spice selection", 499, 699], ["Organic honey", 399, 599], ["Assorted dry fruits", 799, 1099]]],
  ["Footwear", [["Sports shoes", 1799, 2499], ["Women's sandals", 999, 1499], ["Casual slippers", 399, 599], ["Casual shoes", 1499, 1999]]],
  ["Sports & Fitness", [["Cricket bat", 1999, 2799], ["Dumbbell set", 1499, 1999], ["Yoga mat", 799, 1199], ["Badminton racket", 1299, 1899]]],
  ["Books & Stationery", [["Notebook set", 299, 449], ["Pen set", 199, 299], ["Hardcover diary", 349, 499], ["Educational book", 499, 749]]],
  ["Toys & Games", [["Toy car", 699, 999], ["Plush teddy bear", 799, 1199], ["Building blocks set", 999, 1499], ["Family board game", 699, 999]]],
  ["Automotive", [["Motorcycle helmet", 1799, 2499], ["Bike cover", 799, 1199], ["Car cleaning kit", 699, 999], ["Car phone holder", 399, 599]]],
  ["Jewellery & Accessories", [["Traditional earrings", 599, 899], ["Traditional bangles", 699, 999], ["Necklace set", 1499, 2199], ["Fashion bracelet", 399, 599]]],
  [HEALTHCARE_CATEGORY_NAME, HEALTHCARE_DEMO_PRODUCTS.map(({ name, price, originalPrice }) => [name, price, originalPrice])],
];

function toSellerSlug(name) {
  return name.toLowerCase().replaceAll(" ", "-");
}

export function createDemoSellerProfiles(categories, businesses) {
  return categories.flatMap((category) => {
    const featuredSeller = FEATURED_SELLER_DETAILS.find((item) => item.categoryId === category.id);
    if (!featuredSeller) return [];
    const business = businesses.find((item) => item.categoryId === category.id && item.name === featuredSeller.name);
    if (!business) throw new Error(`Missing featured demo business "${featuredSeller.name}" for category: ${category.id}`);
    return [{
      id: business.id,
      name: business.name,
      slug: business.slug,
      category: category.name,
      district: business.district,
      pinCode: business.pincode,
      location: `${business.district} – ${business.pincode}`,
      image: featuredSeller.image,
      fallbackImage: business.image,
      ownerName: business.ownerName,
      verified: business.isVerified,
      isDemoSeller: true,
    }];
  });
}

export function createDemoFeaturedProducts(categories, sellers) {
  return demoCatalog.flatMap(([category, items], categoryIndex) => {
    const categoryRecord = categories.find((item) => item.name === category) || categories[categoryIndex];
    const categoryName = categoryRecord?.name || category;
    const seller = sellers.find((business) => business.category === categoryName) || sellers[categoryIndex];
    if (!seller) return [];
    return items.map(([name, price, originalPrice], productIndex) => ({
      id: 101 + categoryIndex * 4 + productIndex,
      name,
      price,
      originalPrice,
      seller: seller.name,
      sellerSlug: seller.slug || toSellerSlug(seller.name),
      category: categoryName,
      image: `/images/products/${name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.jpg`,
      hoverImage: null,
      district: seller.district,
      pinCode: seller.pinCode,
      isDemoListing: true,
      ...(categoryName === HEALTHCARE_CATEGORY_NAME ? { isHealthcareDemo: true } : {}),
    }));
  });
}

function ProductPrice({ product }) {
  const discount = !product.isDemoListing && !product.isDemoCollectionListing && product.originalPrice > product.price
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  return (
    <div className="featured-product-prices">
      <strong>{formatCurrency(product.price)}</strong>
      {discount > 0 && <><del>{formatCurrency(product.originalPrice)}</del><span>{discount}% OFF</span></>}
    </div>
  );
}

function ProductRating({ product }) {
  const count = Number(product.ratingCount);
  const rating = Number(product.rating);
  if (product.isDemoListing || !Number.isFinite(count) || count <= 0 || !Number.isFinite(rating) || rating < 0 || rating > 5) {
    return <span className="featured-product-rating is-empty">No reviews yet</span>;
  }
  return (
    <span className="featured-product-rating" aria-label={`${rating.toFixed(1)} out of 5 from ${count} reviews`}>
      <RatingStars rating={rating} className="featured-rating-stars" />
      <strong>{rating.toFixed(1)}</strong>
      <span>({new Intl.NumberFormat("en-IN").format(count)})</span>
    </span>
  );
}

function FeaturedIcon({ name, size = 16 }) {
  const paths = {
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z" />,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    store: <><path d="M3 10h18l-1.6-6H4.6L3 10Z" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    chevronLeft: <path d="m15 18-6-6 6-6" />,
    chevronRight: <path d="m9 18 6-6-6-6" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function SellerInfo({ product }) {
  const sellerSlug = product.sellerSlug || product.seller.toLowerCase().replaceAll(" ", "-");
  const location = !product.isDemoListing && product.district && product.pinCode
    ? `${product.district} – ${product.pinCode}`
    : product.isDemoListing ? "Demo listing" : "Seller location unavailable";

  return (
    <div className="featured-seller-info">
      <Link to={`/business/${sellerSlug}`} className="featured-seller-name" onClick={(event) => event.stopPropagation()}>
        <FeaturedIcon name="store" />
        <span>{product.seller}</span>
        {product.sellerVerified === true && !product.isDemoListing && <span className="featured-verified" aria-label="Verified seller">✓</span>}
      </Link>
      <span className="featured-seller-location"><FeaturedIcon name="pin" /><span>{location}</span></span>
    </div>
  );
}

export function FeaturedProductCard({ fashion, product, onAdd, isWishlisted, onToggleWishlist }) {
  const cartState = useCartQuantity();
  const marketplace = useContext(MarketplaceDemoContext);
  const cartItem = !productSizes(product) && productColors(product).length <= 1
    && cartState?.cart.find((entry) => entry.id === product.id);
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);
  const [popCycle, setPopCycle] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [imageSource, setImageSource] = useState(product.image);
  const [alternateImageFailed, setAlternateImageFailed] = useState(false);
  const addTimer = useRef(null);
  const cardRef = useRef(null);
  const deliveryLabel = marketplace?.deliveryLocation
    ? `Delivery by ${getEstimatedDeliveryDate(getMockDeliveryDetails(marketplace.deliveryLocation.pinCode).deliveryDays)}`
    : "Choose a location for delivery estimate";
  const hasAlternateImage = Boolean(product.hoverImage && !alternateImageFailed);
  const fallbackImage = product.isDemoListing && product.categoryId
    ? getDemoProductCategoryFallbackImagePath(product.sourceCategoryId || product.categoryId)
    : null;
  const isOutOfStock = product.inStock === false || (Number.isFinite(product.stock) && product.stock <= 0);
  const isPurchaseRestricted = product.isPurchaseRestricted === true;
  const collectionTier = product.isDemoCollectionListing || !product.isDemoListing
    ? getProductCollectionTier(product)
    : "STANDARD";

  useEffect(() => () => window.clearTimeout(addTimer.current), []);
  useEffect(() => {
    setImageSource(product.image);
    setImageFailed(false);
  }, [product.id, product.image]);

  function handleImageError() {
    if (fallbackImage && imageSource !== fallbackImage) {
      setImageSource(fallbackImage);
      return;
    }
    setImageFailed(true);
  }

  function openProduct(event) {
    if (event.target.closest("button, a")) return;
    navigate(`/product/${product.id}`, {
      state: product.isDemoCollectionListing ? { demoCollectionProduct: product } : undefined,
    });
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && event.target === event.currentTarget) {
      event.preventDefault();
      navigate(`/product/${product.id}`, {
        state: product.isDemoCollectionListing ? { demoCollectionProduct: product } : undefined,
      });
    }
  }

  function handleAdd(item, quantity, sourceElement) {
    (cartState?.changeQuantity || onAdd)(item, quantity, sourceElement);
    if (quantity > 0 && !productSizes(item)) {
      setAdded(true);
      window.clearTimeout(addTimer.current);
      addTimer.current = window.setTimeout(() => setAdded(false), 1100);
    }
  }

  function handleWishlist(event) {
    event.stopPropagation();
    if (!isWishlisted) setPopCycle((cycle) => cycle + 1);
    onToggleWishlist(product.id);
  }

  return (
    <article ref={cardRef} className="featured-product-card" tabIndex={0} role="link" aria-label={`View ${product.name}`} onClick={openProduct} onKeyDown={handleKeyDown}>
      <div className="featured-product-image">
        {product.isHealthcareDemo && <span className="healthcare-demo-badge">DEMO</span>}
        {product.isDemoCollectionListing && <span className="collection-demo-badge">DEMO SAMPLE</span>}
        {collectionTier !== "STANDARD" && <span className={`product-collection-badge tier-${collectionTier.toLowerCase()}`}>{collectionTier === "LUXURY" ? "Luxe" : "Premium"}</span>}
        <VirtualTryOn product={product} user={cartState?.user} onAdd={handleAdd} compact />
        <div className={`featured-product-media${hasAlternateImage ? " has-hover-image" : ""}`}>
          {imageSource && !imageFailed ? (
            <>
              <img className="featured-product-image-primary" src={imageSource} alt={product.name} loading="lazy" onError={handleImageError} />
              {hasAlternateImage && <img className="featured-product-image-alternate" src={product.hoverImage} alt="" aria-hidden="true" loading="lazy" onError={() => setAlternateImageFailed(true)} />}
            </>
          ) : (
            <div className="featured-image-missing">Product photo unavailable</div>
          )}
        </div>
        <button type="button" className={`featured-wishlist ${isWishlisted ? "is-active" : ""}`} aria-label={`${isWishlisted ? "Remove" : "Add"} ${product.name} ${isWishlisted ? "from" : "to"} wishlist`} aria-pressed={isWishlisted} onClick={handleWishlist}>
          <FeaturedIcon name="heart" size={18} />
          {popCycle > 0 && (
            <span key={popCycle} className="wish-pop-burst" aria-hidden="true">
              {Array.from({ length: 9 }, (_, index) => (
                <span key={index} className={`wish-pop-particle wish-pop-particle-${index + 1}`}>
                  <FeaturedIcon name="heart" size={index === 4 ? 17 : 14} />
                </span>
              ))}
            </span>
          )}
        </button>
      </div>
      <div className="featured-product-info">
        {product.brand && <span className="featured-product-brand">{product.brand}</span>}
        <h3>{product.name}</h3>
        {fashion && <div className="ff-meta">
          {fashionRow(product, true)?.attrs.colour.map(value => <i key={value} title={value} aria-label={value}
            style={{ backgroundColor: swatches[value.toLowerCase()] || value }} />)}
        </div>}
        <ProductRating product={product} />
        <ProductPrice product={product} />
        <SellerInfo product={product} />
        <span className="featured-delivery-estimate">{deliveryLabel}</span>
        {isPurchaseRestricted && <span className="featured-stock-status">Unavailable in demo</span>}
        {isOutOfStock && !isPurchaseRestricted && <span className="featured-stock-status">Out of stock</span>}
        {product.isPurchaseRestricted
            ? <button type="button" className="featured-add-button" disabled>Unavailable</button>
          : isOutOfStock && !cartItem
            ? <button type="button" className="featured-add-button" disabled>Out of stock</button>
          : <CartQuantityControl product={product} quantity={cartItem?.quantity || 0} onAdd={handleAdd} className={`featured-add-button${added ? " is-added" : ""}`} sourceElement={cardRef.current?.querySelector(".featured-product-image-primary")} />}
      </div>
    </article>
  );
}

export default function FeaturedProducts({ categories, products, demoProducts, businesses, onAdd, wishlist, onToggleWishlist, catalogueStatus, demoFallback }) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [visibleCount, setVisibleCount] = useState(categories.length);
  const [gridColumnCount, setGridColumnCount] = useState(6);
  const filterTrack = useRef(null);
  const productGrid = useRef(null);

  useEffect(() => {
    const grid = productGrid.current;
    if (!grid) return undefined;

    const updateGridColumns = () => {
      const columns = window.getComputedStyle(grid).gridTemplateColumns.split(/\s+/).filter(Boolean).length;
      setGridColumnCount(columns);
      setVisibleCount((count) => Math.ceil(Math.max(count, categories.length) / columns) * columns);
    };

    const resizeObserver = new ResizeObserver(updateGridColumns);
    resizeObserver.observe(grid);
    updateGridColumns();
    window.addEventListener("resize", updateGridColumns);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateGridColumns);
    };
  }, [categories.length]);

  const catalog = useMemo(() => {
    const categoryGroups = categories.map((category) => {
      const categoryProducts = products.filter((product) =>
        (product.categoryId === category.id || product.category === category.name)
          && product.image
          && (product.isDatabaseProduct || (product.district && product.pinCode))
      );
      const productIds = new Set(categoryProducts.map((product) => product.id));
      return [
        ...categoryProducts,
        ...demoProducts.filter((product) => product.category === category.name && !productIds.has(product.id)),
      ];
    });
    const maxProductsInCategory = Math.max(0, ...categoryGroups.map((group) => group.length));
    return Array.from({ length: maxProductsInCategory }, (_, productIndex) =>
      categoryGroups.flatMap((group) => group[productIndex] ? [group[productIndex]] : [])
    ).flat();
  }, [categories, products, demoProducts]);
  const filteredProducts = activeCategory === "all" ? catalog : catalog.filter((product) => product.categoryId === activeCategory);
  const visibleProducts = activeCategory === "all" ? filteredProducts.slice(0, visibleCount) : filteredProducts;

  function getCurrentGridColumnCount() {
    if (!productGrid.current) return gridColumnCount;
    const columns = window.getComputedStyle(productGrid.current).gridTemplateColumns.split(/\s+/).filter(Boolean).length;
    return columns || gridColumnCount;
  }

  function selectCategory(category) {
    setActiveCategory(category);
    const columns = getCurrentGridColumnCount();
    setGridColumnCount(columns);
    setVisibleCount(Math.ceil(categories.length / columns) * columns);
  }

  function showMoreProducts() {
    const columns = getCurrentGridColumnCount();
    setGridColumnCount(columns);
    setVisibleCount((count) => Math.ceil(Math.max(count, categories.length) / columns) * columns + columns);
  }

  function scrollCategories(direction) {
    filterTrack.current?.scrollBy({ left: direction * 280, behavior: "smooth" });
  }

  return (
    <section className="section featured-products-section" aria-labelledby="featured-products-heading">
      <div className="section-head">
        <div><span className="eyebrow">Curated finds</span><h2 id="featured-products-heading">Featured products</h2></div>
        <Link to="/shop" className="text-link">Shop all</Link>
      </div>
      {(demoFallback || demoProducts.length > 0) && <p className="featured-demo-note" role="note">Showing sample demo products; products, sellers, prices and locations are not live listings.</p>}
      {catalogueStatus === "loading" && <p className="featured-demo-note" role="status">Loading the live product catalogue…</p>}
      {catalogueStatus === "success" && products.length === 0 && demoProducts.length === 0 && !demoFallback && <p className="featured-demo-note" role="status">No live products are available yet.</p>}
      <div className="featured-category-filter">
        <button type="button" className="featured-scroll-arrow" aria-label="Scroll categories left" onClick={() => scrollCategories(-1)}><FeaturedIcon name="chevronLeft" /></button>
        <div className="featured-filter-track" ref={filterTrack} aria-label="Filter featured products by category">
          <button type="button" className={activeCategory === "all" ? "is-active" : ""} aria-pressed={activeCategory === "all"} onClick={() => selectCategory("all")}>All Products</button>
          {categories.map((category) => (
            <button type="button" key={category.id} className={activeCategory === category.id ? "is-active" : ""} aria-pressed={activeCategory === category.id} onClick={() => selectCategory(category.id)}>{category.name}</button>
          ))}
        </div>
        <button type="button" className="featured-scroll-arrow" aria-label="Scroll categories right" onClick={() => scrollCategories(1)}><FeaturedIcon name="chevronRight" /></button>
      </div>
      <div className="featured-products-grid" key={activeCategory} ref={productGrid}>
        {visibleProducts.map((product) => (
          <FeaturedProductCard
            key={product.id}
            product={product}
            businesses={businesses}
            onAdd={onAdd}
            isWishlisted={wishlist.includes(product.id)}
            onToggleWishlist={onToggleWishlist}
          />
        ))}
      </div>
      {activeCategory === "all" && visibleCount < filteredProducts.length && (
        <button type="button" className="featured-view-more" onClick={showMoreProducts}>View more products</button>
      )}
    </section>
  );
}
import CartQuantityControl, { useCartQuantity } from "../../../components/CartQuantityControl";
