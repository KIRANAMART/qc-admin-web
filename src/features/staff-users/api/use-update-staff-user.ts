'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toProfileBody, type StaffUserInput } from '../schemas/staff-user';
import type { StaffUser } from '../types';
import { staffUserKeys } from './keys';

const sameIds = (a: string[], b: string[]) =>
  a.length === b.length && a.toSorted().join() === b.toSorted().join();

/**
 * PATCH /access/users/{id} for the profile, then PUT /access/users/{id}/access when the roles
 * changed (scope kept as it is). Your own roles are never sent: you can't change your own access.
 */
export function useUpdateStaffUser(user: StaffUser, { isSelf }: { isSelf: boolean }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: StaffUserInput) => {
      const path = { staffUser: user.id };
      let updated = (
        await unwrap(
          browserApi().PATCH('/access/users/{staffUser}', {
            params: { path },
            body: toProfileBody(input)
          })
        )
      ).data;
      const currentRoles = user.roles.map((role) => role.id);
      if (!isSelf && !sameIds(currentRoles, input.roleIds)) {
        updated = (
          await unwrap(
            browserApi().PUT('/access/users/{staffUser}/access', {
              params: { path },
              body: { role_ids: input.roleIds, scope: user.scope }
            })
          )
        ).data;
      }
      return updated;
    },
    meta: { handlesOwnErrors: true },
    onSuccess: (updated) => {
      queryClient.setQueryData(staffUserKeys.detail(user.id), updated);
      return queryClient.invalidateQueries({ queryKey: staffUserKeys.all });
    }
  });
}
