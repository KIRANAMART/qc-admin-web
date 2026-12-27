import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** One lookup by name, outside the list on the screen. */
export const searchBrands = async (search: string) =>
  (await unwrap(browserApi().GET('/catalog/brands', { params: { query: { search } } }))).data;
