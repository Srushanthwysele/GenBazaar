import { isDatabaseProductId } from "./catalogueMapper.js";

export function isDatabaseCartItem(item) {
  return !item?.isDemoGiftCard && isDatabaseProductId(item?.id);
}

export function getCartAvailability(item, availabilityById) {
  if (!isDatabaseCartItem(item)) {
    const stock = Number.isFinite(item?.stock) ? Math.max(0, item.stock) : 10;
    return { status: stock > 0 ? "available" : "out_of_stock", stock };
  }
  if (item?.availability === "unavailable") {
    return { status: "unavailable", stock: Number(item.stock) || 0 };
  }
  return availabilityById?.get(String(item.id)) || { status: "checking", stock: null };
}

export function getCartAvailabilityLabel(item, availability) {
  if (availability.status === "checking") return "Checking availability…";
  if (availability.status === "unknown") return "Availability unavailable";
  if (availability.status === "unavailable") return "Product unavailable";
  if (availability.stock <= 0) return "Out of stock";
  if (item.quantity > availability.stock) {
    return `Only ${availability.stock} left · insufficient quantity`;
  }
  return availability.stock <= 2 ? `Only ${availability.stock} left` : "In stock";
}

export function markCartAvailability(items, productIds) {
  const ids = new Set(productIds.map(String));
  return items.map((item) => ids.has(String(item.id)) && isDatabaseCartItem(item)
    ? { ...item, stock: null, availabilityStatus: "checking" }
    : item);
}

export function mergeCartAvailability(items, availabilityById) {
  return items.map((item) => {
    const availability = availabilityById.get(String(item.id));
    if (!availability || !isDatabaseCartItem(item)) return item;
    return {
      ...item,
      stock: availability.stock,
      availabilityStatus: availability.status,
    };
  });
}

export async function fetchCartAvailability(productIds, fetchProduct) {
  const ids = [...new Set(productIds.map(String).filter(isDatabaseProductId))];
  const entries = await Promise.all(ids.map(async (id) => {
    try {
      const product = await fetchProduct(id);
      if (!Number.isFinite(product?.stock) || product.stock < 0) {
        return [id, { status: "unknown", stock: null }];
      }
      const stock = Math.floor(product.stock);
      return [id, { status: stock > 0 ? "available" : "out_of_stock", stock }];
    } catch (error) {
      return [id, error?.status === 404
        ? { status: "out_of_stock", stock: 0 }
        : { status: "unknown", stock: null }];
    }
  }));
  return new Map(entries);
}

export function getCheckoutAvailabilityRefreshIds(error, cartItems) {
  const message = String(error?.message || "");
  if (!/insufficient stock|one or more products are unavailable/i.test(message)) {
    return null;
  }
  const cartIds = [...new Set(cartItems.filter(isDatabaseCartItem).map((item) => String(item.id)))];
  const affectedIds = [...new Set(
    [...message.matchAll(/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/ig)]
      .map(([id]) => id)
      .filter((id) => cartIds.includes(id)),
  )];
  return affectedIds.length ? affectedIds : cartIds;
}
