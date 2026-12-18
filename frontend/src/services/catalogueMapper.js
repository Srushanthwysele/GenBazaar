export function mapDatabaseProduct(product) {
  return {
    ...product,
    isDatabaseProduct: true,
    hoverImage: null,
  };
}

export function isDatabaseProductId(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(id),
  );
}
