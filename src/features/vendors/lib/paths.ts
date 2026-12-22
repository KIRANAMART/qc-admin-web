import { AUDIT_PATH } from '@/features/staff-users/lib/paths';
import type { VendorTabKey } from '../types';

export const VENDORS_PATH = '/dashboard/partners/vendors';

export const vendorHref = (id: string) => `${VENDORS_PATH}/${encodeURIComponent(id)}`;
export const editVendorHref = (id: string) => `${vendorHref(id)}/edit`;
export const vendorTabHref = (id: string, tab: VendorTabKey) =>
  tab === 'profile' ? vendorHref(id) : `${vendorHref(id)}/${tab}`;
/** Audit log filtered to this vendor, last 30 days. */
export const vendorHistoryHref = (id: string) =>
  `${AUDIT_PATH}?range=30d&record=${encodeURIComponent(id)}`;
