import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** One lookup by name, outside the list on the screen. */
export const searchTaxClasses = async (search: string) =>
  (await unwrap(browserApi().GET('/catalog/tax-classes', { params: { query: { search } } }))).data;
