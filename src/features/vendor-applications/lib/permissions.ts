import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { ApplicationAbilities } from '../types';

/**
 * Who may decide comes with each application (`can_decide`, `private_masked`): the backend knows the
 * permission and the status. Only the filters are worked out here.
 */
export function applicationAbilities(
  user: Pick<SessionUser, 'permissions' | 'scopeLevel'>
): ApplicationAbilities {
  return {
    canFilterCities: user.scopeLevel === 'platform' && can(user.permissions, 'stores.cities.view')
  };
}
