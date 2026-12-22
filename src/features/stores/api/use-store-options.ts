'use client';

import { skipToken, useQuery } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { storeKeys } from './keys';

/** Most stores one request may return. */
const PER_PAGE = 100;

/** GET /stores: every store of one city, A to Z, to pick from. Nothing is asked without a city. */
export function useStoreOptions(cityId: string | null) {
  return useQuery({
    queryKey: [...storeKeys.lists, 'options', cityId],
    queryFn: cityId === null ? skipToken : () => allStoresOf(cityId)
  });
}

async function allStoresOf(cityId: string) {
  const page = (number: number) =>
    unwrap(
      browserApi().GET('/stores', {
        params: { query: { city_id: cityId, sort: 'name', per_page: PER_PAGE, page: number } }
      })
    );
  const first = await page(1);
  const others = Array.from({ length: Math.ceil(first.meta.total / PER_PAGE) - 1 }, (_, i) =>
    page(i + 2)
  );
  return [first, ...(await Promise.all(others))].flatMap((result) => result.data);
}
