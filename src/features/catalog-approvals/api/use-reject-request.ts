'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { RejectBody, ProductRequest } from '../types';
import { applyRequest } from './apply-request';

/** POST .../reject: final for this request; the vendor sees the reason. */
export function useRejectRequest({ id }: Pick<ProductRequest, 'id'>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: RejectBody) =>
      (
        await unwrap(
          browserApi().POST('/catalog/product-requests/{productRequest}/reject', {
            params: { path: { productRequest: id } },
            body
          })
        )
      ).data,
    // The caller shows its own errors.
    meta: { handlesOwnErrors: true },
    onSuccess: (request) => applyRequest(queryClient, request)
  });
}
