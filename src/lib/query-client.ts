// Mirrors TanStack's official Next.js App Router example:
// https://github.com/TanStack/query/blob/main/examples/react/nextjs-app-prefetching/app/get-query-client.ts
// plus the KiranaMart rules (KAN-58): retry only what can succeed on retry, and one
// global error handler (src/lib/api/handle-api-error.ts) for every query and mutation.
import {
  MutationCache,
  QueryCache,
  QueryClient,
  defaultShouldDehydrateQuery,
  environmentManager
} from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError, setRetryQueries } from '@/lib/api/handle-api-error';

export const MAX_QUERY_RETRIES = 2;

/** Network errors and 5xx get up to 2 retries; 4xx (bad input, 401, 403, 404, 429) never. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_QUERY_RETRIES) return false;
  return error instanceof ApiError ? error.isRetryable : false;
}

function onError(error: unknown, source: 'query' | 'mutation' = 'query') {
  // Toasts and redirects only make sense in the browser.
  if (!environmentManager.isServer()) void handleApiError(error, undefined, source);
}

export function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      // A query that shows its own error (the document viewer, KAN-318) gets no toast on top;
      // an ended session is still handled here.
      onError: (error, query) => {
        const ended = error instanceof ApiError && error.status === 401;
        if (ended || !query.meta?.handlesOwnErrors) onError(error);
      }
    }),
    mutationCache: new MutationCache({
      // Login/reset screens show their errors inline (meta.handlesOwnErrors, KAN-164).
      onError: (error, _variables, _context, mutation) => {
        if (!mutation.meta?.handlesOwnErrors) onError(error, 'mutation');
      }
    }),
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        retry: shouldRetryQuery
      },
      mutations: {
        // Never repeat a write automatically (it could create an order twice).
        retry: false
      },
      dehydrate: {
        // include pending queries in dehydration
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) || query.state.status === 'pending',
        // Next.js redacts errors itself and needs the originals to detect dynamic pages
        shouldRedactErrors: () => false
      }
    }
  });
}

let browserQueryClient: QueryClient | undefined = undefined;

export function getQueryClient() {
  if (environmentManager.isServer()) {
    // Server: always make a new query client
    return makeQueryClient();
  } else {
    // Browser: reuse one client so React suspending during the initial render
    // doesn't throw the cache away
    if (!browserQueryClient) {
      const client = makeQueryClient();
      browserQueryClient = client;
      // After a silent token refresh (KAN-170) the queries that got 401 run again.
      setRetryQueries(() => void client.invalidateQueries());
    }
    return browserQueryClient;
  }
}
