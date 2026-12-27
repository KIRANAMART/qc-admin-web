'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { searchText } from '../lib/hsn';
import { taxClassKeys, type TaxClassListParams } from './keys';

/** GET /catalog/tax-classes: one server page; meta.gst_rates has the rates to pick from. */
export function useTaxClassList(params: TaxClassListParams) {
  return useQuery({
    queryKey: taxClassKeys.list(params),
    queryFn: () =>
      unwrap(
        browserApi().GET('/catalog/tax-classes', {
          params: {
            query: {
              search: searchText(params.search) || undefined,
              gst_rate: params.rate ?? undefined,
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
