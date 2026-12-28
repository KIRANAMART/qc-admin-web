import type { CountGoodsBody } from '../../types';

/** Products that are counted but not saved on the server yet, by the id of their line. */
export type UnsentGoods = Record<string, CountGoodsBody>;

/** One device can be used by several people, so each has their own numbers. */
export const unsentGoodsKey = (receiptId: string, userId: string) =>
  `inventory.receipt.${receiptId}.${userId}`;

const isBody = (value: unknown): value is CountGoodsBody =>
  typeof value === 'object' &&
  value !== null &&
  Number.isInteger((value as CountGoodsBody).came) &&
  Array.isArray((value as CountGoodsBody).batches);

/** What is kept on this device since the last time. Anything unreadable is left out. */
export function readUnsentGoods(key: string): UnsentGoods {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? '{}');
    if (typeof saved !== 'object' || saved === null) return {};
    return Object.fromEntries(
      Object.entries(saved).filter((entry): entry is [string, CountGoodsBody] => isBody(entry[1]))
    );
  } catch {
    return {};
  }
}

export function writeUnsentGoods(key: string, goods: UnsentGoods): void {
  try {
    if (Object.keys(goods).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(goods));
  } catch {
    // A private window or a full disk: they stay on the page until it is closed.
  }
}
