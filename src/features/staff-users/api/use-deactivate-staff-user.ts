'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { DeactivateInput } from '../schemas/staff-user-status';
import { staffUserKeys } from './keys';

/** POST /access/users/{id}/deactivate: signs the user out everywhere; reason goes to the audit log. */
export function useDeactivateStaffUser(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: DeactivateInput) =>
      (
        await unwrap(
          browserApi().POST('/access/users/{staffUser}/deactivate', {
            params: { path: { staffUser: id } },
            body: { reason: input.reason.trim() }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: (user) => {
      queryClient.setQueryData(staffUserKeys.detail(id), user);
      return queryClient.invalidateQueries({ queryKey: staffUserKeys.all });
    }
  });
}
