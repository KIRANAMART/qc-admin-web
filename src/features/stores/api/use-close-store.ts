'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toCloseBody, type CloseStoreInput } from '../schemas/close-store';
import { applyStoreSwitch } from './apply-store-switch';

/** POST /stores/{id}/close with a reason. 409 when someone else closed it first. */
export function useCloseStore(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CloseStoreInput) =>
      (
        await unwrap(
          browserApi().POST('/stores/{store}/close', {
            params: { path: { store: id } },
            body: toCloseBody(input)
          })
        )
      ).data,
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: (store) => applyStoreSwitch(queryClient, store)
  });
}
