'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { staffUserKeys } from './keys';

/** POST /access/users/{id}/reactivate: same roles and scope come back. */
export function useReactivateStaffUser(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/access/users/{staffUser}/reactivate', {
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
