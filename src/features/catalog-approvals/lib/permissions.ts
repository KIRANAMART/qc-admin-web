import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { RequestAbilities } from '../types';

export const DECIDE_PERMISSION = 'catalog.approvals.approve';

/** The backend checks all of this again; here it only hides what would answer 403. */
export const requestAbilities = (
  user: Pick<SessionUser, 'permissions' | 'scopeLevel'>
): RequestAbilities => ({
  canDecide: user.scopeLevel === 'platform' && can(user.permissions, DECIDE_PERMISSION),
  canViewCategories: can(user.permissions, 'catalog.categories'),
  canViewProducts: can(user.permissions, 'catalog.products'),
  canViewVendors: can(user.permissions, 'partners.vendors')
});
