'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toCategoryBody, type CategoryInput } from '../schemas/category';
import type { Category } from '../types';
import { categoryKeys } from './keys';

/**
 * PATCH /catalog/categories/{id}: the whole form plus the version that was loaded. 409 when someone
 * else saved first or the category can't go to that place. Used by the form and by Hide / Show.
 */
export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      category,
      input
    }: {
      category: Pick<Category, 'id' | 'version'>;
      input: CategoryInput;
    }) =>
      (
        await unwrap(
          browserApi().PATCH('/catalog/categories/{category}', {
            params: { path: { category: category.id } },
            body: { ...toCategoryBody(input), version: category.version }
          })
        )
      ).data,
    meta: { handlesOwnErrors: true },
    // Also after a refusal: then the tree on the screen is old.
    onSettled: () => queryClient.invalidateQueries({ queryKey: categoryKeys.list })
  });
}
