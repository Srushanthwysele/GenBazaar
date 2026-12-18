export function wishlistEntryFromApi(item) {
  const productSnapshot = {
    id: item.productId,
    name: item.name,
    description: item.description,
    price: item.price,
    originalPrice: item.price,
    image: item.image,
    images: item.images,
    stock: item.stock,
    inStock: item.inStock,
    availability: item.availability,
    status: item.status,
    seller: item.seller,
    sellerSlug: item.sellerSlug,
    category: item.category,
    categoryId: item.categoryId,
  };
  return {
    id: item.productId,
    wishlistItemId: item.id,
    savedAt: item.createdAt,
    productSnapshot,
  };
}
