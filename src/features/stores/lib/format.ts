import { formatWhen } from '@/features/audit-log/lib/format';
import type {
  Store,
  StoreCloseReason,
  StoreListItem,
  StoreStatus,
  StoreStatusChange,
  StoreType
} from '../types';

export const STORE_STATUSES = ['open', 'closed', 'setup'] as const satisfies readonly StoreStatus[];
export const STORE_TYPES = ['company', 'franchise'] as const satisfies readonly StoreType[];

export const STATUS_LABELS: Record<StoreStatus, string> = {
  open: 'Open',
  closed: 'Closed',
  setup: 'Setup'
};

export const TYPE_LABELS: Record<StoreType, string> = {
  company: 'Company',
  franchise: 'Franchise'
};

export const REASON_LABELS: Record<StoreCloseReason, string> = {
  staff_shortage: 'Staff shortage',
  stock_problem: 'Stock problem',
  power_or_equipment: 'Power or equipment failure',
  bad_weather: 'Bad weather',
  safety_or_emergency: 'Safety or emergency',
  planned_maintenance: 'Planned maintenance',
  other: 'Other'
};

export const isSetUp = (setup: Store['setup']) => setup.service_area && setup.timings;

/** "a service area", "timings", "a service area and timings", or null when nothing is missing. */
export function missingSetup(setup: Store['setup']): string | null {
  if (isSetUp(setup)) return null;
  if (setup.timings) return 'a service area';
  if (setup.service_area) return 'timings';
  return 'a service area and timings';
}

/** The small line under the status in the list; null when the status says it all. */
export function statusHint(store: Pick<StoreListItem, 'status' | 'setup' | 'closed'>) {
  if (store.status === 'setup') {
    const missing = missingSetup(store.setup);
    return missing ? `Needs ${missing.replace(/^a /, '')}` : 'Ready to open';
  }
  if (store.status === 'closed' && store.closed) {
    const { reason, changed_at } = store.closed;
    return [reason && REASON_LABELS[reason], formatWhen(changed_at)].filter(Boolean).join(', ');
  }
  return null;
}

/** List footer: "6 stores: 3 open, 1 closed, 2 in setup". */
export function storesSummary(total: number, counts?: Record<StoreStatus, number>): string {
  const all = `${total} ${total === 1 ? 'store' : 'stores'}`;
  if (!counts) return all;
  const parts = STORE_STATUSES.filter((status) => counts[status] > 0).map((status) =>
    status === 'setup' ? `${counts.setup} in setup` : `${counts[status]} ${status}`
  );
  const counted = STORE_STATUSES.reduce((sum, status) => sum + counts[status], 0);
  // With a status filter the counts can cover more than the rows: then the total is enough.
  return parts.length > 1 && counted === total ? `${all}: ${parts.join(', ')}` : all;
}

/** "Plot 8, DLF Road, Gachibowli, Hyderabad 500032" */
export const addressLine = (store: Store) =>
  `${store.building_street}, ${store.area}, ${store.city.name} ${store.pincode}`;

/** "+91 98000 00001"; a number the backend already masked stays as it is. */
export function contactPhone(store: Pick<Store, 'contact_phone' | 'contact_masked'>): string {
  if (store.contact_masked) return store.contact_phone;
  return store.contact_phone.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');
}

/** "Bad weather, by Rahul Nair" / "By Ravi Kumar" */
export function changeText(change: StoreStatusChange): string {
  const by = change.changed_by ? `by ${change.changed_by}` : '';
  const reason = change.reason ? REASON_LABELS[change.reason] : '';
  return [reason, by].filter(Boolean).join(', ');
}
