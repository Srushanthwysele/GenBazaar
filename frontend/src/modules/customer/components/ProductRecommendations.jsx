import { productColors, productSizes } from "../productSizes";
import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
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

function RecommendationCard({ product, onAdd, wishlist, onToggleWishlist, deliveryLabel }) {
  const [imageFailed, setImageFailed] = useState(false);
  const cartState = useCartQuantity();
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
    <article className="recommendation-card">
      <div className="recommendation-card-media">
        <Link to={productHref} className="recommendation-card-image-link" aria-label={`View ${product.name}`}>
          {product.image && !imageFailed
            ? <img src={product.image} alt={product.name} loading="lazy" onError={() => setImageFailed(true)} />
            : <span className="recommendation-image-placeholder">Image unavailable</span>}
        </Link>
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
          {discount > 0 && <><del>{formatCurrency(originalPrice)}</del><span>{discount}% off</span></>}
        </div>
        <p className="recommendation-delivery">{deliveryLabel}</p>
        {isOutOfStock || isPurchaseRestricted
          ? <button type="button" className="cart-quantity-add recommendation-add" disabled>{isPurchaseRestricted ? "Unavailable" : "Out of stock"}</button>
          : <CartQuantityControl
            product={product}
            quantity={cartItem?.quantity || 0}
            onAdd={cartState?.changeQuantity || onAdd}
            className="recommendation-add"
          />}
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
}) {
  const headingId = useId();
  const trackRef = useRef(null);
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
    <section className="product-recommendations" aria-labelledby={headingId}>
      <div className="recommendation-heading">
        <div>
          <span className="eyebrow">Picked for you</span>
          <h2 id={headingId}>{title}</h2>
        </div>
        {viewAllHref && <Link to={viewAllHref} className="recommendation-view-all">View All</Link>}
        {onClear && <button type="button" className="recommendation-clear" onClick={onClear}>Clear history</button>}
        <div className="recommendation-arrows">
          <button type="button" aria-label="Scroll recommendations left" onClick={() => scroll(-1)}><span aria-hidden="true">‹</span></button>
          <button type="button" aria-label="Scroll recommendations right" onClick={() => scroll(1)}><span aria-hidden="true">›</span></button>
        </div>
      </div>
      {error && !uniqueProducts.length && !loading
        ? <p className="recommendation-message" role="status">{error}</p>
        : loading
          ? <div className="recommendation-track recommendation-skeleton-track">{Array.from({ length: 5 }, (_, index) => <RecommendationSkeleton key={index} />)}</div>
          : uniqueProducts.length
            ? <div className="recommendation-track" ref={trackRef} aria-label={title}>
              {uniqueProducts.map((product) => (
                <RecommendationCard
                  key={product.id}
                  product={product}
                  onAdd={onAdd}
                  wishlist={wishlist}
                  onToggleWishlist={onToggleWishlist}
                  deliveryLabel={deliveryLabel}
                />
              ))}
            </div>
            : <p className="recommendation-message">{title === "Recently Viewed" ? "Products you view will appear here." : "There are no similar in-stock products available right now."}</p>}
    </section>
  );
}
