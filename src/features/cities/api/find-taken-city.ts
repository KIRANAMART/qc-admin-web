import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import type { CityInput } from '../schemas/city';
import type { City } from '../types';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The city that already uses this name (in this state) or code, for the "Open Pune" link.
 * The API error doesn't carry its id. Null when it can't be found; the form works without it.
 */
export async function findTakenCity(
  field: 'name' | 'code',
  input: Pick<CityInput, 'name' | 'state' | 'code'>
): Promise<City | null> {
  const isSame = (city: City) =>
    field === 'code'
      ? same(city.code, input.code)
      : same(city.name, input.name) && city.state === input.state;
  try {
    const { data } = await unwrap(
      browserApi().GET('/stores/cities', {
        params: { query: { search: input[field].trim(), per_page: 100 } }
      })
    );
    return data.find(isSame) ?? null;
  } catch {
    return null;
  }
}
