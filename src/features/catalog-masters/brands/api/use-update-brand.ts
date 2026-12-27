'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toBrandBody, type BrandInput } from '../schemas/brand';
import type { Brand } from '../types';
import { brandKeys } from './keys';

/**
 * PATCH /catalog/brands/{id}: the whole form plus the version that was loaded, 409 when someone else
 * saved first. Used by the form and by Hide / Show.
 */
export function useUpdateBrand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      brand,
      input
    }: {
      brand: Pick<Brand, 'id' | 'version'>;
      input: BrandInput;
    }) =>
      (
        await unwrap(
          browserApi().PATCH('/catalog/brands/{brand}', {
            params: { path: { brand: brand.id } },
            body: { ...toBrandBody(input), version: brand.version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    // Also after a refusal: then the list on the screen is old.
    onSettled: () => queryClient.invalidateQueries({ queryKey: brandKeys.lists })
  });
}
