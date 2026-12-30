import { productColors, productSizes } from "../productSizes";
import { useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CartQuantityControl, { useCartQuantity } from "../../../components/CartQuantityControl";
import { formatCurrency, getDiscountPercentage } from "../../../services/cartPricing";
import { Store } from "lucide-react";
import RatingStars from "./RatingStars";
import "./ProductRecommendations.css";

function RecommendationSkeleton() {
  return (
    <div className="recommendation-skeleton" aria-hidden="true">
      <span />
      <i />
      <i />
      <i />
    </div>
  );
}

function RecommendationCard({ product, onAdd, wishlist, onToggleWishlist, deliveryLabel, variant, viewedTime, onRemoveProduct }) {
  const [imageFailed, setImageFailed] = useState(false);
  const cartState = useCartQuantity();
  const compact = variant === "recently-viewed";
  const cartItem = !productSizes(product) && productColors(product).length <= 1
    && cartState?.cart.find((item) => String(item.id) === String(product.id));
  const isWishlisted = wishlist.some((id) => String(id) === String(product.id));
  const originalPrice = Number(product.originalPrice) || Number(product.price);
  const price = Number(product.price) || 0;
  const discount = getDiscountPercentage(originalPrice, price);
  const isOutOfStock = product.inStock === false
    || product.availability === "out_of_stock"
    || (Number.isFinite(product.stock) && product.stock <= 0);
  const isPurchaseRestricted = product.isPurchaseRestricted === true;
  const productHref = `/product/${encodeURIComponent(product.id)}`;

  return (
    <article className={`recommendation-card${compact ? " recommendation-card-recently-viewed" : ""}`}>
      <div className="recommendation-card-media">
        <Link to={productHref} className="recommendation-card-image-link" aria-label={`View ${product.name}`}>
          {product.image && !imageFailed
            ? <img src={product.image} alt={product.name} loading="lazy" onError={() => setImageFailed(true)} />
            : <span className="recommendation-image-placeholder">Image unavailable</span>}
        </Link>
        {!compact && <>
          <button
            type="button"
            className={`recommendation-wishlist${isWishlisted ? " is-active" : ""}`}
            aria-label={`${isWishlisted ? "Remove" : "Add"} ${product.name} ${isWishlisted ? "from" : "to"} wishlist`}
            aria-pressed={isWishlisted}
            onClick={() => onToggleWishlist(product.id, product)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z" /></svg>
          </button>
          {discount > 0 && <span className="recommendation-discount">{discount}% OFF</span>}
        </>}
      </div>
      <div className="recommendation-card-info">
        <Link to={productHref} className="recommendation-product-name">{product.name}</Link>
        <Link to={`/business/${product.sellerSlug || String(product.seller || "dailymrt").toLowerCase().replaceAll(" ", "-")}`} className="recommendation-seller">
          <Store size={13} aria-hidden="true" />
          <span>{product.seller || "Seller details unavailable"}</span>
          {product.sellerVerified === true && !product.isDemoListing && <span className="recommendation-verified">Verified</span>}
        </Link>
        {Number(product.ratingCount) > 0 && Number.isFinite(Number(product.rating)) && Number(product.rating) >= 0 && Number(product.rating) <= 5 && !product.isDemoListing
          ? <div className="recommendation-rating" aria-label={`${Number(product.rating).toFixed(1)} out of 5, ${Number(product.ratingCount)} reviews`}>
            <RatingStars rating={Number(product.rating)} className="recommendation-rating-stars" />
            <b>{Number(product.rating).toFixed(1)}</b>
            <small>({new Intl.NumberFormat("en-IN").format(Number(product.ratingCount))})</small>
          </div>
          : <span className="recommendation-rating-empty">No reviews yet</span>}
        <div className="recommendation-prices">
          <strong>{formatCurrency(price)}</strong>
          {discount > 0 && <><del>{formatCurrency(originalPrice)}</del>{!compact && <span>{discount}% off</span>}</>}
        </div>
        {compact
          ? <>
            <time className="recently-viewed-time">{viewedTime}</time>
            <button
              type="button"
              className="recently-viewed-remove"
              aria-label={`Remove ${product.name} from recently viewed products`}
              onClick={() => onRemoveProduct(product.id)}
            >
              Remove Product
            </button>
          </>
          : <>
            <p className="recommendation-delivery">{deliveryLabel}</p>
            {isOutOfStock || isPurchaseRestricted
              ? <button type="button" className="cart-quantity-add recommendation-add" disabled>{isPurchaseRestricted ? "Unavailable" : "Out of stock"}</button>
              : <CartQuantityControl
                product={product}
                quantity={cartItem?.quantity || 0}
                onAdd={cartState?.changeQuantity || onAdd}
                className="recommendation-add"
              />}
          </>}
      </div>
    </article>
  );
}

export default function ProductRecommendations({
  title = "Similar Products",
  products = [],
  onAdd,
  wishlist,
  onToggleWishlist,
  deliveryLabel,
  viewAllHref,
  loading = false,
  error = "",
  onClear,
  excludeProductId,
  variant = "default",
  eyebrow = "Picked for you",
  subtitle,
  headingIcon,
  viewAllToggle = false,
  clearLabel = "Clear history",
  viewedTimeByProductId = {},
  onRemoveProduct,
  emptyMessage,
  emptyActionHref,
  emptyActionLabel,
}) {
  const headingId = useId();
  const trackId = useId();
  const trackRef = useRef(null);
  const navigate = useNavigate();
  const [showAll, setShowAll] = useState(false);
  const compact = variant === "recently-viewed";
  const uniqueProducts = [];
  const seenProductIds = new Set([String(excludeProductId)]);
  for (const product of products || []) {
    const id = String(product.id);
    if (seenProductIds.has(id)) continue;
    seenProductIds.add(id);
    uniqueProducts.push(product);
  }

  function scroll(direction) {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector(".recommendation-card");
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 16;
    track.scrollBy({ left: direction * ((card?.getBoundingClientRect().width || track.clientWidth) + gap) * 2, behavior: "smooth" });
  }

  return (
    <section className={`product-recommendations${compact ? " product-recommendations-recently-viewed" : ""}`} aria-labelledby={headingId}>
      <div className="recommendation-heading">
        <div className="recommendation-heading-main">
          {headingIcon && <span className="recommendation-heading-icon" aria-hidden="true">{headingIcon}</span>}
          <div className="recommendation-heading-copy">
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            <h2 id={headingId}>{title}</h2>
            {subtitle && <p className="recommendation-subtitle">{subtitle}</p>}
          </div>
        </div>
        {uniqueProducts.length > 0 && viewAllHref && <Link to={viewAllHref} className="recommendation-view-all">View All</Link>}
        {uniqueProducts.length > 0 && viewAllToggle && <button type="button" className="recommendation-view-all" aria-controls={trackId} aria-expanded={showAll} onClick={() => setShowAll((expanded) => !expanded)}>{showAll ? "Show Less" : "View All"}</button>}
        {uniqueProducts.length > 0 && onClear && <button type="button" className="recommendation-clear" onClick={onClear}>{clearLabel}</button>}
        {uniqueProducts.length > 0 && !showAll && <div className="recommendation-arrows">
          <button type="button" aria-label="Scroll recommendations left" onClick={() => scroll(-1)}><span aria-hidden="true">‹</span></button>
          <button type="button" aria-label="Scroll recommendations right" onClick={() => scroll(1)}><span aria-hidden="true">›</span></button>
        </div>}
      </div>
      {error && !uniqueProducts.length && !loading
        ? <p className="recommendation-message" role="status">{error}</p>
        : loading
          ? <div id={trackId} className="recommendation-track recommendation-skeleton-track">{Array.from({ length: 5 }, (_, index) => <RecommendationSkeleton key={index} />)}</div>
          : uniqueProducts.length
            ? <div id={trackId} className={`recommendation-track${showAll ? " is-expanded" : ""}`} ref={trackRef} aria-label={title}>
              {uniqueProducts.map((product) => (
                <RecommendationCard
                  key={product.id}
                  product={product}
                  onAdd={onAdd}
                  wishlist={wishlist}
                  onToggleWishlist={onToggleWishlist}
                  deliveryLabel={deliveryLabel}
                  variant={variant}
                  viewedTime={viewedTimeByProductId[String(product.id)]}
                  onRemoveProduct={onRemoveProduct}
                />
              ))}
            </div>
            : emptyMessage
              ? <div className="recently-viewed-empty">
                <p>{emptyMessage}</p>
                {emptyActionHref && emptyActionLabel && <button className="recently-viewed-explore" type="button" onClick={() => navigate(emptyActionHref)}>{emptyActionLabel}</button>}
              </div>
              : <p className="recommendation-message">{title === "Recently Viewed" ? "Products you view will appear here." : "There are no similar in-stock products available right now."}</p>}
    </section>
  );
}
