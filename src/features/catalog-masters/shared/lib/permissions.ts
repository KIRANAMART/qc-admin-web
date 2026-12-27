import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { CatalogAbilities, CatalogMaster } from '../types';

/** Action codes of the backend permission catalog, e.g. catalog.brands.edit. */
export const catalogPermission = (master: CatalogMaster, action: 'create' | 'edit' | 'delete') =>
  `catalog.${master}.${action}`;

/** The backend checks all of this again; here it only hides what would answer 403. */
export function catalogAbilities(
  user: Pick<SessionUser, 'permissions' | 'scopeLevel'>,
  master: CatalogMaster
): CatalogAbilities {
  const may = (action: 'create' | 'edit' | 'delete') =>
    user.scopeLevel === 'platform' && can(user.permissions, catalogPermission(master, action));
  return {
    canCreate: may('create'),
    canEdit: may('edit'),
    canDelete: may('delete'),
    canViewProducts: can(user.permissions, 'catalog.products'),
    canViewHistory: can(user.permissions, 'access.audit')
  };
}
