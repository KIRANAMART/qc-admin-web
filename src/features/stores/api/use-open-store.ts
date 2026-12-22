'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { applyStoreSwitch } from './apply-store-switch';

/** POST /stores/{id}/open. 409 when it is already open or its setup is not finished. */
export function useOpenStore(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (await unwrap(browserApi().POST('/stores/{store}/open', { params: { path: { store: id } } })))
        .data,
    // The dialog shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: (store) => applyStoreSwitch(queryClient, store)
  });
}
