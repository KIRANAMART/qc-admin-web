// Global error handling for every TanStack Query query and mutation (KAN-58),
// wired in src/lib/query-client.ts. Screens don't need their own 401/403 code.
//   401 -> end the session once, then /session-expired?next=<current page> (IAM-W1.3)
//   403 -> toast "no access"
//   any other ApiError -> toast with the backend's message and the request id
import { toast } from '@kiranamart/ui-web';
import { ApiError } from './api-error';

export interface ErrorHandlerDeps {
  logout: () => Promise<unknown>;
  redirect: (url: string) => void;
  currentPath: () => string;
  notify: (message: string, description?: string) => void;
}

const browserDeps: ErrorHandlerDeps = {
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

let loggingOut = false;

/** Test helper: allow the 401 flow to run again. */
export function resetErrorHandlerState(): void {
  loggingOut = false;
}

export async function handleApiError(
  error: unknown,
  deps: ErrorHandlerDeps = browserDeps
): Promise<void> {
  if (!(error instanceof ApiError)) {
    deps.notify('Something went wrong. Please try again.');
    return;
  }

  if (error.status === 401) {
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
