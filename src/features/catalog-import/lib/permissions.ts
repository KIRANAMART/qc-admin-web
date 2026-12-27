import { catalogAbilities } from '@/features/catalog-masters/shared/lib/permissions';
import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { ImportAbilities } from '../types';

export const IMPORT_PERMISSION = 'catalog.import.create';

/** The backend checks all of this again; here it only hides what would answer 403. */
export function importAbilities(
  user: Pick<SessionUser, 'permissions' | 'scopeLevel'>
): ImportAbilities {
  // An import can do what the product form can.
  const { canCreate, canEdit } = catalogAbilities(user, 'products');
  return {
    canImport: canCreate && canEdit && can(user.permissions, IMPORT_PERMISSION),
    canViewProducts: can(user.permissions, 'catalog.products'),
    canViewCategories: can(user.permissions, 'catalog.categories'),
    canViewBrands: can(user.permissions, 'catalog.brands')
  };
}
