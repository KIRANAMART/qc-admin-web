import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { VendorAbilities, VendorTabKey } from '../types';

// Action codes from the backend permission catalog (module.entry.action).
export const VENDOR_PERMISSIONS = {
  edit: 'partners.vendors.edit',
  switch: 'partners.vendors.approve'
} as const;

/** The backend checks all of this again; here it only hides what would answer 403. */
export function vendorAbilities(
  user: Pick<SessionUser, 'permissions' | 'scopeLevel'>
): VendorAbilities {
  const has = (permission: string) => can(user.permissions, permission);
  return {
    canEdit: has(VENDOR_PERMISSIONS.edit),
    canSwitch: has(VENDOR_PERMISSIONS.switch),
    canViewApplications: has('partners.onboarding.view'),
    canViewLocations: has('partners.vendor-locations'),
    canViewHistory: has('access.audit'),
    canViewCommission: user.scopeLevel === 'platform' && has('finance.commission'),
    canFilterCities: user.scopeLevel === 'platform' && has('stores.cities.view')
  };
}

const TABS: { key: VendorTabKey; label: string }[] = [
  { key: 'profile', label: 'Profile' },
  { key: 'locations', label: 'Locations' },
  { key: 'areas', label: 'Delivery areas' },
  { key: 'staff', label: 'Staff' }
];

/** Tabs of the vendor page (VND-W2.2). One the admin may not open is left out. */
export const vendorTabs = ({ canViewLocations }: VendorAbilities) =>
  TABS.filter(({ key }) => canViewLocations || (key !== 'locations' && key !== 'areas'));
