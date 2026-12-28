import type { RateChange } from '../../types';

/** 14.5 -> "14.5%". */
export const percentText = (percent: number) => `${percent.toLocaleString('en-IN')}%`;

/** "28 vendors", "1 vendor", "no vendor yet". */
export const vendorsText = (count: number) =>
  count === 0
    ? 'no vendor yet'
    : `${count.toLocaleString('en-IN')} ${count === 1 ? 'vendor' : 'vendors'}`;

/** "Sri Lakshmi Stores 12% → 8%". */
export function rateChangeTitle({
  action,
  vendor_id: id,
  vendor_name: name,
  old_percent: before,
  new_percent: after
}: RateChange): string {
  if (id === null) {
    return before === null
      ? `Default rate ${percentText(after)} set`
      : `Default ${percentText(before)} → ${percentText(after)}`;
  }
  const values =
    before === null ? percentText(after) : `${percentText(before)} → ${percentText(after)}`;
  return `${name ?? 'Deleted vendor'} ${values}${action === 'removed' ? ', back to the default' : ''}`;
}
