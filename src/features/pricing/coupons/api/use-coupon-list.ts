'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { priceKeys } from '../../shared/api/keys';
import type { CouponTab } from '../../types';
import { placeFilter } from '../lib/place-filter';

export interface CouponListParams {
  tab: CouponTab;
  search: string;
  /** "city:<id>", "store:<id>" */
  where: string | null;
  page: number;
  perPage: number;
}

/** The API refuses one letter. */
const MIN_LETTERS = 2;

/** GET /pricing/coupons: one tab, the next to end first, with the numbers of all tabs. */
export function useCouponList(
  { tab, search, where, page, perPage }: CouponListParams,
  enabled = true
) {
  const words = search.trim().length < MIN_LETTERS ? '' : search.trim();
  return useQuery({
    queryKey: priceKeys.couponList({ tab, search: words, where, page, perPage }),
    queryFn: () =>
      unwrap(
        browserApi().GET('/pricing/coupons', {
          params: {
            query: {
              status: tab,
              search: words || undefined,
              ...placeFilter(where),
              page,
              per_page: perPage
            }
          }
        })
      ),
    placeholderData: keepPreviousData,
    enabled,
    // The page shows its own error.
    meta: { handlesOwnErrors: true }
  });
}
