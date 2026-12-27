'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cityKeys } from '@/features/cities/api/keys';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toDays, type HoursInput } from '../schemas/opening-hours';
import { storeKeys } from './keys';

/**
 * PUT /stores/{id}/timings: all seven days and the version that was loaded (null = first hours).
 * 409 TIMINGS_VERSION_CONFLICT when someone else saved first.
 */
export function useSaveOpeningHours(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ input, version }: { input: HoursInput; version: number | null }) =>
      (
        await unwrap(
          browserApi().PUT('/stores/{store}/timings', {
            params: { path: { store: id } },
            body: { days: toDays(input), version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: (saved) => {
      queryClient.setQueryData(storeKeys.timings(id), saved);
      // The first hours are a step of the store setup, and a city can go live with it.
      void queryClient.invalidateQueries({ queryKey: storeKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: storeKeys.lists });
      void queryClient.invalidateQueries({ queryKey: cityKeys.lists });
    }
  });
}
