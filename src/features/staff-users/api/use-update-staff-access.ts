'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cityKeys } from '@/features/cities/api/keys';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { StaffScope } from '../types';
import { staffUserKeys } from './keys';

export interface StaffAccessInput {
  roleIds: string[];
  scope: StaffScope;
}

/**
 * PUT /access/users/{id}/access (IAM-B3, needs access.scope.edit): replaces the roles and the
 * data scope. Applies within a minute without signing the user out; audit logged.
 */
export function useUpdateStaffAccess(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ roleIds, scope }: StaffAccessInput) =>
      (
        await unwrap(
          browserApi().PUT('/access/users/{staffUser}/access', {
            params: { path: { staffUser: userId } },
            body: { role_ids: roleIds, scope }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: (updated) => {
      queryClient.setQueryData(staffUserKeys.detail(userId), updated);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: staffUserKeys.all }),
        // users_count per role changes
        queryClient.invalidateQueries({ queryKey: ['roles'] }),
        // the City head column of the cities list
        queryClient.invalidateQueries({ queryKey: cityKeys.lists })
      ]);
    }
  });
}
