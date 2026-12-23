export const SHOP_BY_BUDGET_LIMITS = Object.freeze([99, 299, 599, 799, 999]);

export function getShopByBudgetUrl(limit) {
  const budget = Number(limit);
  if (!SHOP_BY_BUDGET_LIMITS.includes(budget)) {
    throw new RangeError(`Unsupported Shop by Budget limit: ${limit}`);
  }

  const params = new URLSearchParams({
    maxPrice: String(budget),
    budget: String(budget),
    sort: "price-low",
  });
  return `/shop?${params.toString()}`;
}

export function getShopByBudgetLimit(searchParams) {
  const value = searchParams.get("budget");
  if (value === null) return null;

  const budget = Number(value);
  return SHOP_BY_BUDGET_LIMITS.includes(budget)
    && searchParams.get("maxPrice") === String(budget)
    && searchParams.get("maxExclusive") !== "1"
    ? budget
    : null;
}

export function isProductWithinBudget(product, limit) {
  const price = Number(product?.price);
  return Number.isFinite(limit) && Number.isFinite(price) && price >= 0 && price <= limit;
}
