import { daysUntil, formatDate, formatDay } from '@/features/vendor-applications/lib/dates';
import type { Vendor, VendorEvent, VendorListItem, VendorPerson, VendorStatus } from '../types';
import { EVENT_LABELS, FIELD_LABELS, SUSPEND_REASON_LABELS } from './labels';

/** A licence that ends within this many days is shown as a warning, as the backend does. */
const LICENCE_WARN_DAYS = 30;

const days = (count: number) => (count === 1 ? '1 day' : `${count} days`);

/** "Licence ended 3 days ago", "Licence ends in 24 days", or null when it is far away. */
export function licenceWarning(date: string | null, now = Date.now()): string | null {
  if (!date) return null;
  const left = daysUntil(date, now);
  if (left < 0) return `Licence ended ${days(-left)} ago`;
  if (left > LICENCE_WARN_DAYS) return null;
  return left === 0 ? 'Licence ends today' : `Licence ends in ${days(left)}`;
}

/** "11226999000123, until 30 Jun 2028" */
export const licenceText = (number: string | null, validUntil: string | null) =>
  [number, validUntil && `until ${formatDate(validUntil)}`].filter(Boolean).join(', ');

export const suspendReasonText = (event: Pick<VendorEvent, 'reason'>) =>
  event.reason ? SUSPEND_REASON_LABELS[event.reason] : null;

/** The one line under the status: why it is suspended, or what needs attention (VND-W2.1). */
export function attentionText(vendor: VendorListItem, now = Date.now()): string | null {
  switch (vendor.attention) {
    case null:
      return null;
    case 'suspended':
      return (
        vendor.suspension &&
        [suspendReasonText(vendor.suspension), formatDay(vendor.suspension.happened_at)]
          .filter(Boolean)
          .join(', ')
      );
    case 'licence_ended':
    case 'licence_ending': {
      const fallback = vendor.attention === 'licence_ended' ? 'Licence ended' : 'Licence ends soon';
      return licenceWarning(vendor.licence_ends_on, now) ?? fallback;
    }
    case 'no_location':
      return 'No location yet';
    case 'no_location_open':
      return 'No location open';
    case 'some_locations_not_open':
      return `${vendor.locations.open} of ${vendor.locations.total} locations open`;
  }
}

/** "31 vendors", "3 suspended vendors" */
export function vendorsSummary(total: number, status: VendorStatus | null): string {
  const noun = total === 1 ? 'vendor' : 'vendors';
  return [total, status, noun].filter((part) => part !== null).join(' ');
}

/** "Edited: shop phone, shop email", "Location added: JP Nagar", "Suspended: Food safety" */
export function eventText(event: VendorEvent): { title: string; details: string | null } {
  const fields = [
    ...new Set(event.changed_fields.map((f) => FIELD_LABELS[f] ?? f.replace(/_/g, ' ')))
  ].join(', ');
  const details = [event.location_name, suspendReasonText(event), fields]
    .filter(Boolean)
    .join(': ');
  return { title: EVENT_LABELS[event.type], details: details || null };
}

/** "by Ravi Kumar", "by Kavya Shetty (vendor)" */
export function eventBy(event: Pick<VendorEvent, 'by_name' | 'by_vendor'>): string {
  if (!event.by_name) return event.by_vendor ? 'by the vendor' : '';
  return `by ${event.by_name}${event.by_vendor ? ' (vendor)' : ''}`;
}

export type LoginState = 'active' | 'invited' | 'expired' | 'off';

export const loginState = (person: Pick<VendorPerson, 'status' | 'invite_expired'>): LoginState => {
  if (person.status === 'active') return 'active';
  if (person.status === 'inactive') return 'off';
  return person.invite_expired ? 'expired' : 'invited';
};

/** The owner never signed in and the link stopped working: staff can send a new one. */
export const needsNewInvite = (vendor: Pick<Vendor, 'owner' | 'status'>) =>
  vendor.status === 'active' && vendor.owner !== null && loginState(vendor.owner) === 'expired';

/** "1 order is still open", "2 orders are still open" */
export const openOrdersText = (count: number) =>
  count === 1 ? '1 order is still open' : `${count} orders are still open`;
