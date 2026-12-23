export function isOrderOwnedBySeller(order, seller) {
  if (seller?.role !== "seller" || !seller.id || !order || typeof order !== "object") return false;

  const sellerId = String(seller.id);
  const items = Array.isArray(order.items) ? order.items : [];
  const orderSellerId = order.sellerUserId == null ? "" : String(order.sellerUserId);

  if (orderSellerId) {
    return orderSellerId === sellerId
      && items.every((item) => !item?.sellerUserId || String(item.sellerUserId) === sellerId);
  }

  return items.length > 0
    && items.every((item) => item?.sellerUserId != null && String(item.sellerUserId) === sellerId);
}

export function getOrdersForSeller(orders, seller) {
  if (!Array.isArray(orders)) return [];
  return orders.filter((order) => order?.demoOrder === true && isOrderOwnedBySeller(order, seller));
}
