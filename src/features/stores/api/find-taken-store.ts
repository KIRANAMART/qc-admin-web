import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { StoreInput } from '../schemas/store';
import type { StoreListItem } from '../types';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The store that already uses this name in the city, for the "Open BLR-01" link.
 * The API error has its code but not its id. Null when it can't be found.
 */
export async function findTakenStore(
  input: Pick<StoreInput, 'name' | 'cityId'>
): Promise<StoreListItem | null> {
  try {
    const { data } = await unwrap(
      browserApi().GET('/stores', {
        params: { query: { search: input.name.trim(), city_id: input.cityId, per_page: 100 } }
      })
    );
    return data.find((store) => same(store.name, input.name)) ?? null;
  } catch {
    return null;
  }
}
