import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** GET /stores/{id}. 404 means "not found or outside your scope". */
export const fetchStore = async (id: string) =>
  (await unwrap(browserApi().GET('/stores/{store}', { params: { path: { store: id } } }))).data;
