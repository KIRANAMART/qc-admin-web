'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toStoreBody, type StoreInput } from '../schemas/store';
import type { Store } from '../types';
import { storeKeys } from './keys';

/**
 * PATCH /stores/{id}: all form fields and the version that was loaded.
 * 409 STORE_VERSION_CONFLICT when someone else saved first.
 */
export function useUpdateStore(store: Pick<Store, 'id' | 'version'>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: StoreInput) =>
      (
        await unwrap(
          browserApi().PATCH('/stores/{store}', {
            params: { path: { store: store.id } },
            body: { ...toStoreBody(input), version: store.version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: (saved) => {
      // Before the detail is set: this also drops the service area, which is relative to the pin.
      void queryClient.invalidateQueries({ queryKey: storeKeys.store(saved.id) });
      queryClient.setQueryData(storeKeys.detail(saved.id), saved);
      void queryClient.invalidateQueries({ queryKey: storeKeys.lists });
    }
  });
}
