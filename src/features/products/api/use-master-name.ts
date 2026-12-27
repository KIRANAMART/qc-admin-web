'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/**
 * Name of the brand or tax class a list is filtered by; the URL only has its id. Undefined while it
 * loads, or when it was deleted: the filter works without it.
 */
export function useMasterName(kind: 'brand' | 'tax_class', id: string | null) {
  return useQuery({
    queryKey: ['catalog', 'master-name', kind, id],
    enabled: id !== null,
    queryFn: async () => {
      const { data } =
        kind === 'brand'
          ? await unwrap(
              browserApi().GET('/catalog/brands/{brand}', { params: { path: { brand: id! } } })
            )
          : await unwrap(
              browserApi().GET('/catalog/tax-classes/{tax_class}', {
                params: { path: { tax_class: id! } }
              })
            );
      return data.name;
    },
    meta: { handlesOwnErrors: true }
  }).data;
}
