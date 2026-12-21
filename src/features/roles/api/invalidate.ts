import type { QueryClient } from '@tanstack/react-query';
import { staffUserKeys } from '@/features/staff-users/api/keys';
import { roleKeys } from './keys';

/** Roles show up in the roles list and in the staff users role filter / pickers. */
export const invalidateRoles = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: roleKeys.all }),
    queryClient.invalidateQueries({ queryKey: staffUserKeys.roles })
  ]);
