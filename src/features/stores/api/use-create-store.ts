'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cityKeys } from '@/features/cities/api/keys';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toStoreBody, type StoreInput } from '../schemas/store';
import { storeKeys } from './keys';

/** POST /stores. The backend gives the code (BLR-07) and the store starts in Setup. */
export function useCreateStore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: StoreInput) =>
      (
        await unwrap(
          browserApi().POST('/stores', { body: { ...toStoreBody(input), city_id: input.cityId } })
        )
      ).data,
    // The form shows field errors itself and toasts the rest.
    meta: { handlesOwnErrors: true },
    onSuccess: (store) => {
      queryClient.setQueryData(storeKeys.detail(store.id), store);
      void queryClient.invalidateQueries({ queryKey: storeKeys.lists });
      // The city list counts stores.
      void queryClient.invalidateQueries({ queryKey: cityKeys.lists });
    }
  });
}
