'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toProfileBody, type StaffUserInput } from '../schemas/staff-user';
import { staffUserKeys } from './keys';

/**
 * POST /access/users. The backend saves the user as Invited and emails a set-password link
 * (48 h). No scope is sent: the new user gets the creator's scope, never wider (IAM-B3);
 * city and store pickers come with the Stores module.
 */
export function useCreateStaffUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: StaffUserInput) =>
      (
        await unwrap(
          browserApi().POST('/access/users', {
            body: { ...toProfileBody(input), role_ids: input.roleIds }
          })
        )
      ).data,
    // The form shows 422 next to the fields; other errors still toast (handled in the form).
    meta: { handlesOwnErrors: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: staffUserKeys.all })
  });
}
