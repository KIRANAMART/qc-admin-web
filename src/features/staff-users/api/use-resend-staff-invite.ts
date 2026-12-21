'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { staffUserKeys } from './keys';

/**
 * POST /access/users/{id}/resend-invite (KAN-171): a new set-password link for a user who is still
 * invited. The previous link stops working.
 */
export function useResendStaffInvite(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/access/users/{staffUser}/resend-invite', {
            params: { path: { staffUser: id } }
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
