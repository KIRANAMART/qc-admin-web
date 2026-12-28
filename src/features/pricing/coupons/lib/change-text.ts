import type { CouponChange, CouponValues } from '../../types';
import { wholeRupees } from '../../settings/lib/text';
import { discountText, offerText, placeNames, whereText } from './coupon-text';
import { DAY_END, DAY_START, shortMoment } from './ist';

const limit = (value: number | null) => value?.toLocaleString('en-IN') ?? 'no limit';
const where = (values: CouponValues) =>
  values.scope_type === 'all' ? 'All cities' : placeNames(values).join('; ');

/** What each value is called, and how it is written. Some belong together on one line. */
const VALUES: {
  fields: (keyof CouponValues)[];
  label: string;
  text: (v: CouponValues) => string;
}[] = [
  { fields: ['code'], label: 'Code', text: (v) => v.code },
  {
    fields: ['type', 'amount_paise', 'percent', 'max_discount_paise'],
    label: 'Discount',
    text: discountText
  },
  {
    fields: ['min_order_paise'],
    label: 'From an item total of',
    text: (v) => wholeRupees(v.min_order_paise)
  },
  { fields: ['starts_at'], label: 'Start', text: (v) => shortMoment(v.starts_at, DAY_START) },
  { fields: ['ends_at'], label: 'End', text: (v) => shortMoment(v.ends_at, DAY_END) },
  { fields: ['total_limit'], label: 'Orders in total', text: (v) => limit(v.total_limit) },
  {
    fields: ['per_customer_limit'],
    label: 'Orders for each customer',
    text: (v) => limit(v.per_customer_limit)
  },
  { fields: ['scope_type', 'places'], label: 'Where', text: where },
  {
    fields: ['is_listed'],
    label: 'In the coupon list',
    text: (v) => (v.is_listed ? 'shown' : 'by code only')
  },
  { fields: ['staff_note'], label: 'Note for staff', text: (v) => v.staff_note ?? 'empty' }
];

/** "Orders in total 1,000 → 5,000", one line for each value that is different. */
export function changedValues({ before, after, changed_fields: changed }: CouponChange): string[] {
  if (!before || !after) return [];
  return VALUES.filter(({ fields }) => fields.some((field) => changed.includes(field))).map(
    ({ label, text }) => `${label} ${text(before)} → ${text(after)}`
  );
}

/** The bold line. */
export function changeTitle(change: CouponChange): string {
  switch (change.action) {
    case 'added':
      return 'Coupon added';
    case 'switched_off':
      return 'Switched off';
    case 'switched_on':
      return 'Switched on';
    case 'deleted':
      return 'Coupon deleted';
    case 'changed': {
      const lines = changedValues(change);
      return lines.length === 1 ? lines[0]! : `${lines.length} values changed`;
    }
  }
}

/** Below it. */
export function changeDetails(change: CouponChange): string[] {
  if (change.action === 'added' && change.after) {
    return [`${offerText(change.after)}, ${whereText(change.after)}`];
  }
  const lines = change.action === 'changed' ? changedValues(change) : [];
  return lines.length === 1 ? [] : lines;
}
