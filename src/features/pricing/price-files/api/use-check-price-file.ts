'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { PriceFile } from '../../types';
import { applyFile, reloadAfterConflict } from './apply-file';

/** POST /pricing/price-files/{id}/check: reads the file again, e.g. when the check is older than a day. */
export function useCheckPriceFile(target: Pick<PriceFile, 'id' | 'number'>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/pricing/price-files/{price_file}/check', {
            params: { path: { price_file: target.id } }
          })
        )
      ).data,
    onSuccess: (file) => applyFile(queryClient, file),
    onError: (error) => reloadAfterConflict(queryClient, target, error)
  });
}
