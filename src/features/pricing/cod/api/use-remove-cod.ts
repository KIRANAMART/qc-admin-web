'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { refreshCod } from './refresh-cod';

/** POST /pricing/cod/cities/{city}/remove: the city follows the default again. */
export function useRemoveCod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      cityId,
      version,
      note
    }: {
      cityId: string;
      version: number;
      note: string | null;
    }) =>
      (
        await unwrap(
          browserApi().POST('/pricing/cod/cities/{city_id}/remove', {
            params: { path: { city_id: cityId } },
            body: { version, note }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshCod(queryClient)
  });
}
