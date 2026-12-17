import { CART_COUPONS, CART_DELIVERY, CART_FEES } from "../config/cartConfig";

export function getMockDeliveryDetails(pinCode) {
  return CART_DELIVERY.pincodeLocations[pinCode] || CART_DELIVERY.fallback;
}

export function getDeliveryFee(subtotal, deliveryLocation) {
  if (!deliveryLocation?.pinCode) return null;
  if (subtotal >= CART_DELIVERY.freeThreshold) return 0;
  return getMockDeliveryDetails(deliveryLocation.pinCode).fee;
}

export function calculateCartSummary(items, couponCode = "", deliveryLocation = null) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const price = items.reduce((sum, item) => sum + (item.originalPrice ?? item.price) * item.quantity, 0);
  const discount = items.reduce((sum, item) => sum + Math.max(0, (item.originalPrice ?? item.price) - item.price) * item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const coupon = CART_COUPONS[couponCode.trim().toUpperCase()];
  const couponEligible = Boolean(coupon && subtotal >= coupon.minimumSubtotal);
  const couponDiscount = !couponEligible
    ? 0
    : coupon.kind === "percent"
      ? Math.min(Math.round(subtotal * coupon.value / 100), coupon.maximumDiscount)
      : Math.min(coupon.value, subtotal);
  const deliverySubtotal = subtotal - couponDiscount;
  const deliveryFee = items.length ? getDeliveryFee(deliverySubtotal, deliveryLocation) : 0;
  const platformFee = items.length ? CART_FEES.platform : 0;
  const handlingFee = items.length ? CART_FEES.handling : 0;
  const convenienceFee = items.length ? CART_FEES.convenience : 0;
  const total = subtotal - couponDiscount + (deliveryFee ?? 0) + platformFee + handlingFee + convenienceFee;

  return {
    itemCount,
    price,
    discount,
    couponDiscount,
    couponEligible,
    couponCode: couponEligible ? couponCode.trim().toUpperCase() : "",
    subtotal,
    deliveryFee,
    platformFee,
    handlingFee,
    convenienceFee,
    total,
    savings: discount + couponDiscount,
    hasDeliveryLocation: Boolean(deliveryLocation?.pinCode),
    freeDeliveryRemaining: Math.max(0, CART_DELIVERY.freeThreshold - deliverySubtotal),
    freeDeliveryProgress: Math.min(100, Math.round((deliverySubtotal / CART_DELIVERY.freeThreshold) * 100)),
  };
}

export function formatCurrency(amount) {
  const numericAmount = Number(amount);
  return `₹${Number.isFinite(numericAmount) ? numericAmount.toLocaleString("en-IN") : "0"}`;
}

export function getDiscountPercentage(originalPrice, price) {
  return originalPrice > price
    ? Math.round(((originalPrice - price) / originalPrice) * 100)
    : 0;
}

export function getEstimatedDeliveryDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
