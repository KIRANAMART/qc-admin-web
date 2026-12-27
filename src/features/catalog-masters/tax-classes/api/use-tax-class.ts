'use client';

import { useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { taxClassKeys } from './keys';

/**
 * GET /catalog/tax-classes/{id} for the panel. Never from cache and never refetched behind the form: the form
 * must save the `version` it shows.
 */
export function useTaxClass(id: string) {
  return useQuery({
    queryKey: taxClassKeys.detail(id),
    queryFn: async () =>
      (
        await unwrap(
          browserApi().GET('/catalog/tax-classes/{tax_class}', {
            params: { path: { tax_class: id } }
          })
        )
      ).data,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });
}
