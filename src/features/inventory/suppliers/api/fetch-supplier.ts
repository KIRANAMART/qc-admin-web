import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** GET /inventory/suppliers/{supplier}, with how well it delivers and what we bought last. */
export const fetchSupplier = async (id: string) =>
  (
    await unwrap(
      browserApi().GET('/inventory/suppliers/{supplier}', { params: { path: { supplier: id } } })
    )
  ).data;
