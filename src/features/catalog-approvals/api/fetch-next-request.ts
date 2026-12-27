import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** Number of the oldest request that still waits, or null when the queue is empty (or can't be read). */
export async function fetchNextRequest(): Promise<string | null> {
  try {
    const { data } = await unwrap(
      browserApi().GET('/catalog/product-requests', {
        params: { query: { status: 'waiting', direction: 'asc', per_page: 1 } }
      })
    );
    return data[0]?.number ?? null;
  } catch {
    return null;
  }
}
