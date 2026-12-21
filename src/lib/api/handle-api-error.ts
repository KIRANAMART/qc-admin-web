// Global error handling for every TanStack Query query and mutation (KAN-58),
// wired in src/lib/query-client.ts. Screens don't need their own 401/403 code.
//   401 -> first try one silent token refresh (KAN-170: the access token lives 15 minutes and a
//          sleeping laptop misses the 10-minute refresh timer); if it works, queries run again.
//          If not, end the session once, then /session-expired?next=<current page> (IAM-W1.3)
//   403 -> toast "no access"
//   any other ApiError -> toast with the backend's message and the request id
import { toast } from '@kiranamart/ui-web';
import { ApiError } from './api-error';

export interface ErrorHandlerDeps {
  /** Rotates the session with the refresh cookie; true when a new access token was issued. */
  refresh: () => Promise<boolean>;
  /** Runs the failed queries again after a successful refresh. */
  retry: () => void;
  logout: () => Promise<unknown>;
  redirect: (url: string) => void;
  currentPath: () => string;
  notify: (message: string, description?: string) => void;
}

const jsonPost = (url: string) =>
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });

/** Set by src/lib/query-client.ts, so this file doesn't import the query client (no cycle). */
let retryQueries: () => void = () => undefined;
export function setRetryQueries(fn: () => void): void {
  retryQueries = fn;
}

const browserDeps: ErrorHandlerDeps = {
  refresh: () => jsonPost('/api/auth/refresh').then((res) => res.ok),
  retry: () => retryQueries(),
  logout: () =>
    fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    }),
  redirect: (url) => window.location.assign(url),
  currentPath: () => `${window.location.pathname}${window.location.search}`,
  // Same message = same toast id, so a query that keeps failing (e.g. refetch every 30 s)
  // updates one toast instead of stacking new ones.
  notify: (message, description) => toast.error(message, { description, id: message })
};

/** A 401 this soon after a successful refresh is real (no loop of refresh + retry). */
export const RENEW_GRACE_MS = 10_000;

let loggingOut = false;
let refreshing: Promise<boolean> | null = null;
let renewedAt = 0;

/** Test helper: allow the 401 flow to run again. */
export function resetErrorHandlerState(): void {
  loggingOut = false;
  refreshing = null;
  renewedAt = 0;
}

/** One refresh for all the queries that failed together; they share its result. */
function renewSession(deps: ErrorHandlerDeps): Promise<boolean> {
  if (Date.now() - renewedAt < RENEW_GRACE_MS) return Promise.resolve(false);
  refreshing ??= deps
    .refresh()
    .catch(() => false)
    .then((ok) => {
      if (ok) {
        renewedAt = Date.now();
        deps.retry();
      }
      return ok;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export async function handleApiError(
  error: unknown,
  deps: ErrorHandlerDeps = browserDeps,
  source: 'query' | 'mutation' = 'query'
): Promise<void> {
  if (!(error instanceof ApiError)) {
    deps.notify('Something went wrong. Please try again.');
    return;
  }

  if (error.status === 401) {
    if (loggingOut) return;
    if (await renewSession(deps)) {
      // Queries run again by themselves; a write is never repeated automatically.
      if (source === 'mutation') deps.notify('Your session was renewed. Please try again.');
      return;
    }
    // Many queries can fail at once; log out and redirect only one time.
    if (loggingOut) return;
    loggingOut = true;
    await deps.logout().catch(() => undefined);
    deps.redirect(`/session-expired?next=${encodeURIComponent(deps.currentPath())}`);
    return;
  }

  const trace = error.requestId ? `Request id: ${error.requestId}` : undefined;
  if (error.status === 403) {
    deps.notify("You don't have access to this.", trace);
    return;
  }
  deps.notify(error.message, trace);
}
