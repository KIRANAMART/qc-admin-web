'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { CodSetting } from '../../types';
import { refreshCod } from './refresh-cod';

export interface SaveCod {
  /** Null: the default. */
  cityId: string | null;
  setting: Pick<CodSetting, 'enabled' | 'max_order_paise' | 'version'>;
  note: string | null;
}

/** PUT /pricing/cod/default or /cities/{city}: 409 when someone else saved first, or nobody could pay. */
export function useSaveCod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ cityId, setting, note }: SaveCod) => {
      const body = { ...setting, note };
      const { data } = await (cityId === null
        ? unwrap(browserApi().PUT('/pricing/cod/default', { body }))
        : unwrap(
            browserApi().PUT('/pricing/cod/cities/{city_id}', {
              params: { path: { city_id: cityId } },
              body
            })
          ));
      return data;
    },
    meta: { handlesOwnErrors: true },
    onSuccess: () => refreshCod(queryClient)
  });
}
