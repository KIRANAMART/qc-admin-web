'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { components } from '@kiranamart/api-admin';
import { cityKeys } from '@/features/cities/api/keys';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { AreaDraft } from '../lib/area-draft';
import { storeKeys } from './keys';

type Body = components['schemas']['SaveServiceAreaRequest'];

const toBody = (draft: AreaDraft): Omit<Body, 'version'> =>
  draft.mode === 'radius'
    ? { mode: 'radius', radius_km: Number(draft.radius) }
    : { mode: 'shape', points: draft.points };

/**
 * PUT /stores/{id}/service-area with the version that was loaded (null = the first area).
 * 409 SERVICE_AREA_OVERLAP or SERVICE_AREA_VERSION_CONFLICT.
 */
export function useSaveServiceArea(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ draft, version }: { draft: AreaDraft; version: number | null }) =>
      (
        await unwrap(
          browserApi().PUT('/stores/{store}/service-area', {
            params: { path: { store: id } },
            body: { ...toBody(draft), version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    onSuccess: (saved) => {
      queryClient.setQueryData(storeKeys.serviceArea(id), saved);
      // The first area is a step of the store setup, and a city can go live with it.
      void queryClient.invalidateQueries({ queryKey: storeKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: storeKeys.lists });
      void queryClient.invalidateQueries({ queryKey: cityKeys.lists });
      // This store is a neighbour in the editors of the other stores.
      void queryClient.invalidateQueries({
        predicate: ({ queryKey: [module, , other, part] }) =>
          module === 'stores' && part === 'service-area' && other !== id
      });
    }
  });
}
