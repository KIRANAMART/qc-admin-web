'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toBrandBody, type BrandInput } from '../schemas/brand';
import { brandKeys } from './keys';

/** POST /catalog/brands. */
export function useCreateBrand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: BrandInput) =>
      (await unwrap(browserApi().POST('/catalog/brands', { body: toBrandBody(input) }))).data,
    // The form shows field errors itself and toasts the rest.
    meta: { handlesOwnErrors: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: brandKeys.lists })
  });
}
