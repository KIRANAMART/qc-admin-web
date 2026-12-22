import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { CityAbilities } from '../types';

// Action codes from the backend permission catalog (module.entry.action).
export const CITY_PERMISSIONS = {
  create: 'stores.cities.create',
  edit: 'stores.cities.edit'
} as const;

/** The backend checks all of this again; here it only hides what would answer 403. */
export function cityAbilities(
  user: Pick<SessionUser, 'permissions' | 'scopeLevel'>
): CityAbilities {
  return {
    canCreate: can(user.permissions, CITY_PERMISSIONS.create) && user.scopeLevel === 'platform',
    canEdit: can(user.permissions, CITY_PERMISSIONS.edit),
    canViewHistory: can(user.permissions, 'access.audit')
  };
}
