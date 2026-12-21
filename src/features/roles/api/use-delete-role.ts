'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { invalidateRoles } from './invalidate';

/** DELETE /access/roles/{id}: custom roles with 0 users only (409 ROLE_IN_USE otherwise). */
export function useDeleteRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await unwrap(browserApi().DELETE('/access/roles/{role}', { params: { path: { role: id } } }));
    },
    meta: { handlesOwnErrors: true },
    onSuccess: () => invalidateRoles(queryClient)
  });
}
