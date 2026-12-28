'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { PriceFile } from '../../types';
import { applyFile, reloadAfterConflict } from './apply-file';

/** POST /pricing/price-files/{id}/start: saves the good rows, or goes on after a stop. */
export function useStartPriceFile(target: Pick<PriceFile, 'id' | 'number'>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (confirmLookAgain: boolean) =>
      (
        await unwrap(
          browserApi().POST('/pricing/price-files/{price_file}/start', {
            params: { path: { price_file: target.id } },
            body: { confirm_look_again: confirmLookAgain }
          })
        )
      ).data,
    onSuccess: (file) => applyFile(queryClient, file),
    onError: (error) => reloadAfterConflict(queryClient, target, error)
  });
}
