import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** GET /catalog/products/{id or number}. */
export const fetchProduct = async (id: string) =>
  (
    await unwrap(
      browserApi().GET('/catalog/products/{product}', { params: { path: { product: id } } })
    )
  ).data;
