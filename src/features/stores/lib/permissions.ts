import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { StoreAbilities } from '../types';

// Action codes from the backend permission catalog (module.entry.action).
export const STORE_PERMISSIONS = {
  create: 'stores.list.create',
  edit: 'stores.list.edit',
  switch: 'stores.timings.edit'
} as const;

/** The backend checks all of this again; here it only hides what would answer 403. */
export function storeAbilities(
  user: Pick<SessionUser, 'permissions' | 'scopeLevel'>
): StoreAbilities {
  const has = (permission: string) => can(user.permissions, permission);
  return {
    canCreate: has(STORE_PERMISSIONS.create) && user.scopeLevel !== 'stores',
    canEdit: has(STORE_PERMISSIONS.edit),
    canSwitch: has(STORE_PERMISSIONS.switch),
    canViewHistory: has('access.audit'),
    // Staff limited to single stores get an empty list of cities.
    canListCities: has('stores.cities.view') && user.scopeLevel !== 'stores',
    allCities: user.scopeLevel === 'platform',
    canViewStore: has('stores.list.view'),
    canViewTimings: has('stores.timings.view'),
    canEditTimings: has(STORE_PERMISSIONS.switch),
    canViewArea: has('stores.area.view'),
    canEditArea: has('stores.area.edit')
  };
}
