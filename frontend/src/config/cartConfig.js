export const CART_STORAGE_KEY = "genbazaar:shopping-cart";
export const SAVED_CART_STORAGE_KEY = "genbazaar:saved-cart-items";
export const ORDER_HISTORY_STORAGE_KEY = "genbazaar:customer-orders";

export const CART_FEES = {
  platform: 7,
  handling: 5,
  convenience: 6,
};

export const CART_DELIVERY = {
  freeThreshold: 1499,
  pincodeLocations: {
    "560001": { city: "Bengaluru", deliveryDays: 2, fee: 25 },
    "400001": { city: "Mumbai", deliveryDays: 3, fee: 35 },
    "110001": { city: "New Delhi", deliveryDays: 3, fee: 30 },
    "600001": { city: "Chennai", deliveryDays: 4, fee: 25 },
  },
  fallback: { deliveryDays: 5, fee: 40 },
};

export const CART_COUPONS = {
  LOCAL10: { kind: "percent", value: 10, maximumDiscount: 250, minimumSubtotal: 500 },
  BAZAAR100: { kind: "fixed", value: 100, minimumSubtotal: 1000 },
};

export const CART_PRODUCT_DETAILS = {
  1: { originalPrice: 1090, stock: 8, deliveryDays: 3, returnPolicy: "7-day returns" },
  2: {
    originalPrice: 1450,
    stock: 2,
    deliveryDays: 4,
    returnPolicy: "7-day returns",
    options: { label: "Colour", values: ["Natural", "Indigo"], defaultValue: "Natural" },
  },
  3: { originalPrice: 740, stock: 5, deliveryDays: 2, returnPolicy: "Food items are not returnable" },
  4: { originalPrice: 1150, stock: 0, deliveryDays: 5, returnPolicy: "7-day returns" },
};
