'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { ImportJob } from '../types';
import { applyImport, reloadAfterConflict } from './apply-import';

/** POST /catalog/imports/{id}/start: imports the good products, or goes on after a stop. */
export function useStartImport(target: Pick<ImportJob, 'id' | 'number'>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (
        await unwrap(
          browserApi().POST('/catalog/imports/{import}/start', {
            params: { path: { import: target.id } }
          })
        )
      ).data,
    onSuccess: (job) => applyImport(queryClient, job),
    onError: (error) => reloadAfterConflict(queryClient, target, error)
  });
}
