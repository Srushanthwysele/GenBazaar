import { resolveApiAssetUrl } from "./api.js";

export function mapDatabaseProduct(product) {
  const images = Array.isArray(product.images)
    ? product.images.map((image) => ({
      ...image,
      url: resolveApiAssetUrl(image.url),
    }))
    : product.images;
  return {
    ...product,
    image: resolveApiAssetUrl(product.image),
    images,
    isDatabaseProduct: true,
    hoverImage: null,
  };
}

export function isDatabaseProductId(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(id),
  );
}
