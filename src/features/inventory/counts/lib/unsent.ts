/** A number that is typed but not saved on the server yet. */
export interface UnsentNumber {
  counted: number | null;
  /** When it was typed (ISO). With two numbers for one product the later one wins. */
  typedAt: string;
}

export type UnsentNumbers = Record<string, UnsentNumber>;

/** One device can be used by several people, so each has their own numbers. */
export const unsentKey = (countId: string, userId: string) =>
  `inventory.count.${countId}.${userId}`;

const isNumber = (value: unknown): value is UnsentNumber => {
  if (typeof value !== 'object' || value === null) return false;
  const { counted, typedAt } = value as Partial<UnsentNumber>;
  return (
    typeof typedAt === 'string' &&
    !Number.isNaN(Date.parse(typedAt)) &&
    (counted === null || (Number.isInteger(counted) && Number(counted) >= 0))
  );
};

/** Numbers kept on this device since the last time. Anything unreadable is left out. */
export function readUnsent(key: string): UnsentNumbers {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? '{}');
    if (typeof saved !== 'object' || saved === null) return {};
    return Object.fromEntries(
      Object.entries(saved).filter((entry): entry is [string, UnsentNumber] => isNumber(entry[1]))
    );
  } catch {
    return {};
  }
}

export function writeUnsent(key: string, numbers: UnsentNumbers): void {
  try {
    if (Object.keys(numbers).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(numbers));
  } catch {
    // A private window or a full disk: they stay on the page until it is closed.
  }
}
