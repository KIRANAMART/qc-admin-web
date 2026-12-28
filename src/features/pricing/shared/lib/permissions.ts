import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { PricingAbilities } from '../../types';

export const SET_PRICE_PERMISSION = 'pricing.price-list.edit';
export const DECIDE_MRP_PERMISSION = 'catalog.products.edit';

/** The backend checks all of this again; here it only hides what would answer 403. */
export function pricingAbilities(
  user: Pick<SessionUser, 'permissions' | 'scopeLevel'>
): PricingAbilities {
  const may = (code: string) => can(user.permissions, code);
  const allCities = user.scopeLevel === 'platform';
  return {
    canViewPrices: may('pricing.price-list'),
    canSetPrices: may(SET_PRICE_PERMISSION),
    canViewRules: may('pricing.rules'),
    canCreateRules: may('pricing.rules.create'),
    canEditRules: may('pricing.rules.edit'),
    canDeleteRules: may('pricing.rules.delete'),
    allCities,
    canViewHistory: may('pricing.history'),
    canDecideMrp: allCities && may(DECIDE_MRP_PERMISSION),
    canViewCategories: may('catalog.categories'),
    canViewBrands: may('catalog.brands'),
    canViewProducts: may('catalog.products')
  };
}
