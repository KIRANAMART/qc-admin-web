const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

/** 2800 -> "₹28.00". Money is in whole paise everywhere, never in fractions of a rupee. */
export const formatPaise = (paise: number) => rupees.format(paise / 100);

/** 2800 -> "28.00", as typed in a price box. */
export const toRupees = (paise: number) =>
  `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, '0')}`;

export const MAX_MRP_PAISE = 9_999_999;

/** "28", "28.5" or "1,028.50" -> paise; null when it is not a price. No decimals are lost. */
export function toPaise(text: string): number | null {
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(text.replace(/[,\s₹]/g, ''));
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}
