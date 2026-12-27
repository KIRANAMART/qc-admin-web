import type { PackUnit } from '../types';

export const PACK_UNITS = [
  'g',
  'kg',
  'ml',
  'l',
  'piece',
  'pack'
] as const satisfies readonly PackUnit[];

const BASE: Record<PackUnit, [unit: string, times: number]> = {
  g: ['g', 1],
  kg: ['g', 1000],
  ml: ['ml', 1],
  l: ['ml', 1000],
  piece: ['piece', 1],
  pack: ['pack', 1]
};

/** "500 ml", "1 kg", "6 pieces". */
export function sizeLabel(size: number, unit: PackUnit): string {
  const many = size !== 1 && (unit === 'piece' || unit === 'pack') ? `${unit}s` : unit;
  return `${size.toLocaleString('en-IN', { maximumFractionDigits: 3 })} ${many}`;
}

/** 0.5 l and 500 ml are the same size, so they get the same key. */
export function sizeKey(size: number, unit: PackUnit): string {
  const [base, times] = BASE[unit];
  return `${Math.round(size * times * 1000)} ${base}`;
}

/** A size above 0 with up to 3 decimals; null when it is not one. */
export function toSize(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d{1,6}(?:\.\d{1,3})?$/.test(trimmed)) return null;
  const size = Number(trimmed);
  return size > 0 ? size : null;
}
