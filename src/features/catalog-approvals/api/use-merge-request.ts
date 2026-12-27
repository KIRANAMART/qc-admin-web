'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { MergeBody, ProductRequest } from '../types';
import { applyRequest } from './apply-request';

/** POST .../merge: the vendor sells the product that is in the catalog already. */
export function useMergeRequest({ id }: Pick<ProductRequest, 'id'>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: MergeBody) =>
      (
        await unwrap(
          browserApi().POST('/catalog/product-requests/{productRequest}/merge', {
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
