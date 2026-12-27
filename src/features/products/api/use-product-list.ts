'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { productKeys, type ProductListParams } from './keys';

/** GET /catalog/products: one server page (CAT-W2.1). */
export function useProductList(params: ProductListParams) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/catalog/products', {
          params: {
            query: {
              search: params.search.trim() || undefined,
              category_id: params.categoryId ?? undefined,
              brand_id: params.brandId ?? undefined,
              status: params.status ?? undefined,
              tax_class_id: params.taxClassId ?? undefined,
              import_id: params.importId ?? undefined,
              sort: params.sort,
              direction: params.direction,
              page: params.page,
              per_page: params.perPage
            }
          }
        })
      ),
    // Keep the old rows on screen (dimmed) while the next ones load.
    placeholderData: keepPreviousData
  });
}
