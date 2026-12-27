'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { reordered } from '../lib/tree';
import { categoryKeys } from './keys';
import type { fetchCategories } from './use-category-list';

type CategoryList = Awaited<ReturnType<typeof fetchCategories>>;

export interface NewOrder {
  /** Null = the main categories. */
  parentId: string | null;
  /** Every category of the branch, in the new order. */
  ids: string[];
}

/** The version of one branch: of its parent, or of the main categories. */
function branchVersion(list: CategoryList | undefined, parentId: string | null): string {
  if (parentId === null) return list?.meta.main_version ?? '';
  return list?.data.find(({ id }) => id === parentId)?.children_version ?? '';
}

/**
 * POST /catalog/categories/reorder. The tree shows the new order at once; when the save is refused
 * the saved order comes back.
 */
export function useReorderCategories() {
  const queryClient = useQueryClient();
  const cached = () => queryClient.getQueryData<CategoryList>(categoryKeys.list);
  return useMutation({
    mutationFn: ({ parentId, ids }: NewOrder) =>
      unwrap(
        browserApi().POST('/catalog/categories/reorder', {
          body: {
            parent_id: parentId,
            category_ids: ids,
            version: branchVersion(cached(), parentId)
          }
        })
      ),
    meta: { handlesOwnErrors: true },
    onMutate: async ({ ids }) => {
      await queryClient.cancelQueries({ queryKey: categoryKeys.list });
      const before = cached();
      if (before) {
        // Only the order changes here, so the versions still belong to what the server has.
        queryClient.setQueryData(categoryKeys.list, {
          ...before,
          data: reordered(before.data, ids)
        });
      }
      return { before };
    },
    onSuccess: (saved) => queryClient.setQueryData(categoryKeys.list, saved),
    onError: (_error, _order, context) => {
      if (context?.before) queryClient.setQueryData(categoryKeys.list, context.before);
      void queryClient.invalidateQueries({ queryKey: categoryKeys.list });
    }
  });
}
