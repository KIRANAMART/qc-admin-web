/**
 * The number under a barcode: 8, 12, 13 or 14 digits. The last digit is worked out from the others,
 * so most typing mistakes are found (same rule as the backend).
 */
export function isBarcode(code: string): boolean {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code)) return false;
  const sum = [...code]
    .toReversed()
    .reduce((total, digit, place) => total + Number(digit) * (place % 2 === 1 ? 3 : 1), 0);
  return sum % 10 === 0;
}
