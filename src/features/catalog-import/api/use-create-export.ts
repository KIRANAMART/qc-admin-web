'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { unwrap } from '@/lib/api/unwrap';
import type { ExportBody } from '../types';
import { fileKeys } from './keys';

/** POST /catalog/exports: the file is made in the background and shows up in the list. */
export function useCreateExport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: ExportBody) =>
      (await unwrap(browserApi().POST('/catalog/exports', { body }))).data,
    // The caller shows its own errors.
    meta: { handlesOwnErrors: true },
    onError: (error) => {
      // Renews the session or signs out, like every other write.
      if (error instanceof ApiError && error.status === 401) {
        void handleApiError(error, undefined, 'mutation');
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: fileKeys.lists })
  });
}
