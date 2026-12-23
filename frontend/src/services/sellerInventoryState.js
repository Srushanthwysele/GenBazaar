export function inventoryQuantityError(value) {
  if (/^-\d+$/.test(String(value).trim())) {
    return "Stock quantity cannot be negative.";
  }
  if (!/^\d+$/.test(String(value).trim())) {
    return "Enter a whole stock quantity.";
  }
  const quantity = Number(value);
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    return "Stock quantity cannot be negative.";
  }
  if (quantity > 2_147_483_647) {
    return "Stock quantity is too large.";
  }
  return "";
}

export function buildInventoryUpdate(value, operation) {
  const error = inventoryQuantityError(value);
  if (error) throw new Error(error);
  return {
    quantity: Number(value),
    operation,
  };
}
