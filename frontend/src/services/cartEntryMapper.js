import { resolveApiAssetUrl } from "./api.js";

export function cartEntryFromApi(item) {
  const price = Number(item.price);
  return {
    id: item.productId,
    cartItemId: item.id,
    name: item.name,
    description: item.description,
    price,
    originalPrice: Number(item.originalPrice ?? price),
    image: resolveApiAssetUrl(item.image),
    images: Array.isArray(item.images)
      ? item.images.map((image) => ({
        ...image,
        url: resolveApiAssetUrl(image.url),
      }))
      : [],
    stock: Number.isFinite(Number(item.stock)) ? Number(item.stock) : 0,
    inStock: Boolean(item.inStock),
    availability: item.availability || "unavailable",
    status: item.status,
    seller: item.seller,
    sellerSlug: item.sellerSlug,
    category: item.category,
    categoryId: item.categoryId,
    quantity: item.quantity,
    canFulfill: Boolean(item.canFulfill),
    selected: true,
    isDatabaseProduct: true,
  };
}

export function cartFromApi(cart) {
  const items = Array.isArray(cart?.items) ? cart.items.map(cartEntryFromApi) : [];
  const restrictedItemsHidden = Number(cart?.restrictedItemsHidden) || 0;
  return {
    updatedAt: cart?.updatedAt || null,
    items,
    subtotal: Number(cart?.subtotal) || 0,
    discount: Number(cart?.discount) || 0,
    total: Number(cart?.total) || 0,
    ...(restrictedItemsHidden > 0 ? { restrictedItemsHidden } : {}),
  };
}
