'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { PriceFile } from '../../types';
import { applyFile, reloadAfterConflict } from './apply-file';

/** POST /pricing/price-files/{id}/stop: saved prices stay; before saving it cancels the file. */
export function useStopPriceFile(target: Pick<PriceFile, 'id' | 'number'>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/pricing/price-files/{price_file}/stop', {
            params: { path: { price_file: target.id } }
          })
        )
      ).data,
    onSuccess: (file) => applyFile(queryClient, file),
    onError: (error) => reloadAfterConflict(queryClient, target, error)
  });
}
