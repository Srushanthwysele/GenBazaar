import { isDatabaseProductId } from "./catalogueMapper.js";

export function createDemoOrder({
  id,
  reference,
  placedAt,
  cart,
  user,
  summary,
  pincode,
  deliveryCity,
  customerName,
  mobile,
  address,
  deliveryOption,
}) {
  if (!Array.isArray(cart) || cart.length === 0) {
    throw new Error("A demo order must contain at least one product.");
  }
  if (cart.some((item) => !item.isDemoListing || isDatabaseProductId(item.id) || item.isDemoGiftCard || item.isPurchaseRestricted)) {
    throw new Error("Demo checkout accepts unrestricted demo products only.");
  }
  if (!id || !reference?.startsWith("DEMO-") || !user?.id) {
    throw new Error("Demo order details are incomplete.");
  }

  return {
    id,
    orderNumber: reference,
    placedAt,
    customerId: user.id,
    items: cart.map((item) => ({ ...item })),
    summary,
    couponCode: summary?.couponCode,
    pincode,
    deliveryCity,
    customerName,
    mobile,
    address,
    deliveryOption,
    status: "Demo confirmation",
    fulfilmentStatus: "simulated",
    paymentStatus: "No payment collected (demo only)",
    isDemoOrder: true,
    isBackendOrder: false,
    supportsCancellation: false,
    statusHistory: [{ key: "simulated", label: "Demo order simulated", at: placedAt }],
  };
}
