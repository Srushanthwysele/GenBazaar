import { useContext, useEffect, useMemo, useState } from "react";
import ProductRecommendations from "./ProductRecommendations";
import { clearRecentlyViewed, getRecentlyViewedIds, RECENTLY_VIEWED_EVENT } from "../recentlyViewed";
import { MarketplaceDemoContext } from "../../../marketplaceContext";
import { getEstimatedDeliveryDate, getMockDeliveryDetails } from "../../../services/cartPricing";

export default function RecentlyViewedProducts({
  products = [],
  userId,
  excludeId,
  onAdd,
  wishlist,
  onToggleWishlist,
}) {
  const activeUserId = userId || "guest";
  const marketplace = useContext(MarketplaceDemoContext);
  const [productIds, setProductIds] = useState(() => getRecentlyViewedIds(activeUserId));
  const deliveryLabel = marketplace?.deliveryLocation
    ? `Delivery by ${getEstimatedDeliveryDate(getMockDeliveryDetails(marketplace.deliveryLocation.pinCode).deliveryDays)}`
    : "Choose a location for delivery estimate";

  useEffect(() => {
    const refresh = (event) => {
      if (!event.detail || event.detail.userId === String(activeUserId)) {
        setProductIds(getRecentlyViewedIds(activeUserId));
      }
    };
    window.addEventListener(RECENTLY_VIEWED_EVENT, refresh);
    return () => window.removeEventListener(RECENTLY_VIEWED_EVENT, refresh);
  }, [activeUserId]);

  const recentlyViewedProducts = useMemo(() => {
    const byId = new Map(products.map((product) => [String(product.id), product]));
    return productIds
      .filter((id) => id !== String(excludeId))
      .map((id) => byId.get(id))
      .filter(Boolean);
  }, [excludeId, productIds, products]);

  if (!recentlyViewedProducts.length) return null;

  return (
    <ProductRecommendations
      title="Recently Viewed"
      products={recentlyViewedProducts}
      onAdd={onAdd}
      wishlist={wishlist}
      onToggleWishlist={onToggleWishlist}
      deliveryLabel={deliveryLabel}
      onClear={() => clearRecentlyViewed(activeUserId)}
    />
  );
}
