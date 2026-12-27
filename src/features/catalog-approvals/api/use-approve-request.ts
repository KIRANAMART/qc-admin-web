'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { ApproveBody, ProductRequest } from '../types';
import { applyRequest } from './apply-request';

/** POST .../approve: the product, the listings of the vendor and the decision, all or nothing. */
export function useApproveRequest({ id }: Pick<ProductRequest, 'id'>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: ApproveBody) =>
      (
        await unwrap(
          browserApi().POST('/catalog/product-requests/{productRequest}/approve', {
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
