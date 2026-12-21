'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toRoleBody, type RoleInput } from '../schemas/role';
import { invalidateRoles } from './invalidate';
import { roleKeys } from './keys';

/** PATCH /access/roles/{id}. Holders get the change within a minute, no sign-out (IAM-B3). */
export function useUpdateRole(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: RoleInput) =>
      (
        await unwrap(
          browserApi().PATCH('/access/roles/{role}', {
            params: { path: { role: id } },
            body: toRoleBody(input)
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: (role) => {
      queryClient.setQueryData(roleKeys.detail(id), role);
      return invalidateRoles(queryClient);
    }
  });
}
