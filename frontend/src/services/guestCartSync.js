export async function fetchAndMergeGuestCart(
  guestItems,
  { getCart, synchronize },
) {
  const currentCart = await getCart();
  if (guestItems.length === 0) {
    return { cart: currentCart, mergedProductIds: [] };
  }

  const mergedCart = await synchronize(guestItems);
  return {
    cart: mergedCart,
    mergedProductIds: [...new Set(guestItems.map((item) => item.productId))],
  };
}
