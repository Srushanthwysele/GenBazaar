const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatCurrency(amount) {
  const numericAmount = Number(amount);
  return INR_FORMATTER.format(Number.isFinite(numericAmount) ? numericAmount : 0);
}
