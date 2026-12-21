'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toRoleBody, type RoleInput } from '../schemas/role';
import { invalidateRoles } from './invalidate';

/** POST /access/roles (custom role). The form shows 422 / 409 itself. */
export function useCreateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: RoleInput) =>
      (await unwrap(browserApi().POST('/access/roles', { body: toRoleBody(input) }))).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => invalidateRoles(queryClient)
  });
}
