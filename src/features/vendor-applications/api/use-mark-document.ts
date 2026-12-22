'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { DocumentMark } from '../types';
import { applyApplication } from './apply-application';

/** PATCH .../documents/{document}: OK, Needs change, or back to To check. */
export function useMarkDocument(applicationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ documentId, mark }: { documentId: string; mark: DocumentMark }) =>
      (
        await unwrap(
          browserApi().PATCH('/partners/applications/{vendorApplication}/documents/{document}', {
            params: { path: { vendorApplication: applicationId, document: documentId } },
            body: { mark }
          })
        )
      ).data,
    // The review page tells an outdated page from other errors.
    meta: { handlesOwnErrors: true },
    onSuccess: (application) => applyApplication(queryClient, application)
  });
}
