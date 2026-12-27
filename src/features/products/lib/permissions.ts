import { catalogAbilities } from '@/features/catalog-masters/shared/lib/permissions';
import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { ProductAbilities } from '../types';

/** The backend checks all of this again; here it only hides what would answer 403. */
export function productAbilities(
  user: Pick<SessionUser, 'permissions' | 'scopeLevel'>
): ProductAbilities {
  const { canCreate, canEdit, canDelete, canViewHistory } = catalogAbilities(user, 'products');
  return {
    canCreate,
    canEdit,
    canDelete,
    canViewHistory,
    canImport: can(user.permissions, 'catalog.import'),
    canViewCategories: can(user.permissions, 'catalog.categories'),
    canViewBrands: can(user.permissions, 'catalog.brands'),
    canViewTax: can(user.permissions, 'catalog.tax'),
    canCreateBrand: catalogAbilities(user, 'brands').canCreate,
    canCreateTax: catalogAbilities(user, 'tax').canCreate
  };
}
