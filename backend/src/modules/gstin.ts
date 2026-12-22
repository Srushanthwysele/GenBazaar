const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function isValidGstin(value: string): boolean {
  const gstin = value.trim().toUpperCase();
  if (!GSTIN_PATTERN.test(gstin)) return false;

  let sum = 0;
  for (let index = 0; index < 14; index += 1) {
    const characterValue = parseInt(gstin[13 - index], 36);
    const product = characterValue * (index % 2 === 0 ? 2 : 1);
    sum += Math.floor(product / 36) + (product % 36);
  }
  const expectedCheckCharacter = ((36 - (sum % 36)) % 36).toString(36).toUpperCase();
  return gstin[14] === expectedCheckCharacter;
}
