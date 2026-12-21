import { CART_COUPONS, CART_DELIVERY, CART_FEES } from "../config/cartConfig.js";
import {
  getCustomerScratchRewardByCode,
  getScratchRewardStatus,
  isRewardProductEligible,
  isScratchRewardCode,
} from "./scratchRewards.js";
import {
  getCustomerVoucherByCode,
  isDemoVoucherCode,
} from "./rewardsHub.js";

export function getMockDeliveryDetails(pinCode) {
  return CART_DELIVERY.pincodeLocations[pinCode] || CART_DELIVERY.fallback;
}

export function getDeliveryFee(subtotal, deliveryLocation) {
  if (!deliveryLocation?.pinCode) return null;
  if (subtotal >= CART_DELIVERY.freeThreshold) return 0;
  return getMockDeliveryDetails(deliveryLocation.pinCode).fee;
}

export function validateCartCoupon(items, couponCode, deliveryLocation = null, customerId = null) {
  const normalizedCode = String(couponCode ?? "").trim().toUpperCase();
  if (!normalizedCode) return { eligible: false, coupon: null, eligibleSubtotal: 0, message: "" };

  let coupon = CART_COUPONS[normalizedCode];
  if (!coupon && isScratchRewardCode(normalizedCode)) {
    if (!customerId) {
      return { eligible: false, coupon: null, eligibleSubtotal: 0, message: "Sign in with the customer account that earned this demo coupon." };
    }
    try {
      coupon = getCustomerScratchRewardByCode(customerId, normalizedCode);
    } catch (error) {
      return {
        eligible: false,
        coupon: null,
        eligibleSubtotal: 0,
        message: `Could not validate this demo coupon: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
    if (!coupon) {
      return { eligible: false, coupon: null, eligibleSubtotal: 0, message: "This demo coupon is not saved to your customer account." };
    }
    const status = getScratchRewardStatus(coupon);
    if (status !== "available") {
      const message = status === "used"
        ? "This demo coupon has already been used."
        : status === "expired"
          ? "This demo coupon has expired."
          : "Reveal this demo coupon before using it.";
      return { eligible: false, coupon: null, eligibleSubtotal: 0, message };
    }
  }

  if (!coupon && isDemoVoucherCode(normalizedCode)) {
    if (!customerId) {
      return { eligible: false, coupon: null, eligibleSubtotal: 0, message: "Sign in with the customer account that claimed this demo voucher." };
    }
    try {
      coupon = getCustomerVoucherByCode(customerId, normalizedCode);
    } catch (error) {
      return {
        eligible: false,
        coupon: null,
        eligibleSubtotal: 0,
        message: `Could not validate this demo voucher: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
    if (!coupon) {
      return { eligible: false, coupon: null, eligibleSubtotal: 0, message: "This demo voucher has not been claimed on your customer account." };
    }
    if (coupon.status !== "claimed") {
      const message = coupon.status === "used"
        ? "This demo voucher has already been used."
        : "This demo voucher has expired.";
      return { eligible: false, coupon: null, eligibleSubtotal: 0, message };
    }
  }

  if (!coupon) {
    return { eligible: false, coupon: null, eligibleSubtotal: 0, message: "That coupon code is not valid." };
  }

  const eligibleItems = items.filter((item) => isRewardProductEligible(item, coupon));
  const eligibleSubtotal = eligibleItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (items.length && !eligibleItems.length) {
    return {
      eligible: false,
      coupon,
      eligibleSubtotal,
      message: coupon.eligibleCategoryLabel
        ? `This coupon only applies to ${coupon.eligibleCategoryLabel.toLowerCase()} products.`
        : "This coupon does not apply to gift card previews.",
    };
  }
  if (eligibleSubtotal < coupon.minimumSubtotal) {
    return {
      eligible: false,
      coupon,
      eligibleSubtotal,
      message: `Add ${formatCurrency(coupon.minimumSubtotal - eligibleSubtotal)} more in eligible products to use this coupon.`,
    };
  }
  if (coupon.kind === "free_delivery" && !deliveryLocation?.pinCode) {
    return { eligible: false, coupon, eligibleSubtotal, message: "Choose a delivery location to use this free-delivery coupon." };
  }
  if (coupon.kind === "free_delivery" && getDeliveryFee(eligibleSubtotal, deliveryLocation) === 0) {
    return { eligible: false, coupon, eligibleSubtotal, message: "Your order already qualifies for free delivery." };
  }
  return { eligible: true, coupon, eligibleSubtotal, message: `${normalizedCode} applied.` };
}

export function calculateCartSummary(items, couponCode = "", deliveryLocation = null, customerId = null) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const price = items.reduce((sum, item) => sum + (item.originalPrice ?? item.price) * item.quantity, 0);
  const discount = items.reduce((sum, item) => sum + Math.max(0, (item.originalPrice ?? item.price) - item.price) * item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const validation = validateCartCoupon(items, couponCode, deliveryLocation, customerId);
  const coupon = validation.eligible ? validation.coupon : null;
  const couponEligible = validation.eligible;
  const couponDiscount = !coupon
    ? 0
    : coupon.kind === "percent"
      ? Math.min(Math.round(validation.eligibleSubtotal * coupon.value / 100), coupon.maximumDiscount ?? Number.POSITIVE_INFINITY)
      : coupon.kind === "fixed"
        ? Math.min(coupon.value, validation.eligibleSubtotal)
        : 0;
  const deliverySubtotal = subtotal - couponDiscount;
  const baseDeliveryFee = items.length ? getDeliveryFee(deliverySubtotal, deliveryLocation) : 0;
  const deliveryDiscount = coupon?.kind === "free_delivery" && baseDeliveryFee !== null ? baseDeliveryFee : 0;
  const deliveryFee = baseDeliveryFee === null ? null : Math.max(0, baseDeliveryFee - deliveryDiscount);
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
    deliveryDiscount,
    couponCode: coupon ? couponCode.trim().toUpperCase() : "",
    couponMessage: validation.message,
    subtotal,
    deliveryFee,
    platformFee,
    handlingFee,
    convenienceFee,
    total,
    savings: discount + couponDiscount + deliveryDiscount,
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
