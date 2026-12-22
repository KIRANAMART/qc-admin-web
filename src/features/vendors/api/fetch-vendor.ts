import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** GET /partners/vendors/{id}. 404 means "not found or outside your cities". */
export const fetchVendor = async (id: string) =>
  (
    await unwrap(
      browserApi().GET('/partners/vendors/{vendor}', { params: { path: { vendor: id } } })
    )
  ).data;
