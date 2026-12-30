import { useEffect, useMemo, useState } from "react";
import { History } from "lucide-react";
import ProductRecommendations from "./ProductRecommendations";
import {
  clearRecentlyViewed,
  formatRecentlyViewedTime,
  getRecentlyViewedEntries,
  RECENTLY_VIEWED_EVENT,
  removeRecentlyViewed,
} from "../recentlyViewed";

export default function RecentlyViewedProducts({
  products = [],
  userId,
  excludeId,
  onAdd,
  wishlist,
  onToggleWishlist,
}) {
  const activeUserId = userId || "guest";
  const [history, setHistory] = useState(() => ({
    userId: activeUserId,
    entries: getRecentlyViewedEntries(activeUserId),
  }));
  const entries = history.userId === activeUserId
    ? history.entries
    : getRecentlyViewedEntries(activeUserId);

  useEffect(() => {
    const refresh = (event) => {
      if (!event.detail || event.detail.userId === String(activeUserId)) {
        setHistory({ userId: activeUserId, entries: getRecentlyViewedEntries(activeUserId) });
      }
    };
    setHistory({ userId: activeUserId, entries: getRecentlyViewedEntries(activeUserId) });
    window.addEventListener(RECENTLY_VIEWED_EVENT, refresh);
    return () => window.removeEventListener(RECENTLY_VIEWED_EVENT, refresh);
  }, [activeUserId]);

  const recentlyViewedProducts = useMemo(() => {
    const byId = new Map(products.map((product) => [String(product.id), product]));
    return entries.flatMap(({ productId, viewedAt }) => {
      if (productId === String(excludeId)) return [];
      const product = byId.get(productId);
      return product ? [{ ...product, recentlyViewedAt: viewedAt }] : [];
    });
  }, [entries, excludeId, products]);

  if (excludeId !== undefined && !recentlyViewedProducts.length) return null;

  return (
    <ProductRecommendations
      title="Recently Viewed Products"
      subtitle={recentlyViewedProducts.length ? "Pick up where you left off." : undefined}
      eyebrow=""
      headingIcon={<History size={22} strokeWidth={1.8} />}
      products={recentlyViewedProducts}
      onAdd={onAdd}
      wishlist={wishlist}
      onToggleWishlist={onToggleWishlist}
      variant="recently-viewed"
      viewAllToggle
      clearLabel="Clear History"
      emptyMessage="Products you view will appear here."
      emptyActionHref="/shop"
      emptyActionLabel="Explore Products"
      viewedTimeByProductId={Object.fromEntries(recentlyViewedProducts.map((product) => [
        String(product.id),
        formatRecentlyViewedTime(product.recentlyViewedAt),
      ]))}
      onRemoveProduct={(productId) => removeRecentlyViewed(productId, activeUserId)}
      onClear={() => clearRecentlyViewed(activeUserId)}
    />
  );
}
