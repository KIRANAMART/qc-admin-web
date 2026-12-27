'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { toCategoryBody, type CategoryInput } from '../schemas/category';
import { categoryKeys } from './keys';

/** POST /catalog/categories. The new category goes last in its branch. */
export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CategoryInput) =>
      (
        await unwrap(
          browserApi().POST('/catalog/categories', {
            body: { ...toCategoryBody(input), slug: input.slug.trim() }
          })
        )
      ).data,
    // The form shows field errors itself and toasts the rest.
    meta: { handlesOwnErrors: true },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.list })
  });
}
