import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { CommissionAbilities, CouponAbilities, PricingAbilities } from '../../types';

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

export const EDIT_COMMISSION_PERMISSION = 'finance.commission.edit';

/** Commission is the same in every city, so the backend answers only staff of all cities, also for reading. */
export const mayOpenCommission = ({ scopeLevel }: Pick<SessionUser, 'scopeLevel'>) =>
  scopeLevel === 'platform';

export function commissionAbilities({
  permissions
}: Pick<SessionUser, 'permissions'>): CommissionAbilities {
  return {
    canEdit: can(permissions, EDIT_COMMISSION_PERMISSION),
    canViewVendors: can(permissions, 'partners.vendors.view'),
    canViewApplications: can(permissions, 'partners.onboarding.view'),
    canFilterCities: can(permissions, 'stores.cities.view')
  };
}

export const CREATE_COUPON_PERMISSION = 'pricing.coupons.create';

export function couponAbilities({
  permissions,
  scopeLevel
}: Pick<SessionUser, 'permissions' | 'scopeLevel'>): CouponAbilities {
  return {
    canCreate: can(permissions, CREATE_COUPON_PERMISSION),
    canEdit: can(permissions, 'pricing.coupons.edit'),
    canDelete: can(permissions, 'pricing.coupons.delete'),
    allCities: scopeLevel === 'platform',
    wholeCities: scopeLevel !== 'stores',
    canViewStores: can(permissions, 'stores.list.view'),
    canOpenOrders: can(permissions, 'orders.detail')
  };
}
