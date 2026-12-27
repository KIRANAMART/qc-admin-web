'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { categoryKeys } from './keys';

export const fetchCategories = () => unwrap(browserApi().GET('/catalog/categories'));

/** GET /catalog/categories: the whole tree as a flat list in display order (CAT-W1.1). */
export function useCategoryList() {
  return useQuery({ queryKey: categoryKeys.list, queryFn: fetchCategories });
}
