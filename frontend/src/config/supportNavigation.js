export const SUPPORT_ROUTE = "/help-center";

export const SUPPORT_CATEGORIES = {
  general: "Other Issues",
  account: "Account Management",
  delivery: "Shipping and Delivery",
  orders: "Order Related Queries",
  payments: "Payments and Refunds",
  refunds: "Payments and Refunds",
  returns: "Returns and Exchanges",
  product: "Other Issues",
  seller: "Seller Related Issues",
  health: "Health & Wellness Products",
};

export function createSupportState({
  section = "contact",
  category = SUPPORT_CATEGORIES.general,
  orderId = "",
  orderNumber = "",
  productId = "",
  productName = "",
  subject = "",
} = {}) {
  return {
    section,
    category,
    orderId,
    orderNumber,
    productId,
    productName,
    subject,
  };
}
