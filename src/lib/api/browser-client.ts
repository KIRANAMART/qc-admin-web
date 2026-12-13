// Typed /admin/v1 client for client components (KAN-58). It calls this app's proxy route
// /api/backend/admin/v1/..., which adds the access token from the httpOnly cookie on the
// server, so the browser gets full types but never sees a token or the backend URL.
// Server components and route handlers use createBackendClient() from ./backend instead.
import { createAdminApiClient, type AdminApiClient } from '@kiranamart/api-admin';

export const BROWSER_API_BASE = '/api/backend/admin/v1';

let client: AdminApiClient | undefined;

export function browserApi(): AdminApiClient {
  // Absolute URL on the current origin (fetch's Request needs one outside a real browser too).
  const baseUrl =
    typeof window === 'undefined'
      ? BROWSER_API_BASE
      : new URL(BROWSER_API_BASE, window.location.origin).toString();
  // Look up fetch per call (not once at creation), so wrappers and test stubs are honoured.
  client ??= createAdminApiClient({ baseUrl, fetch: (request) => globalThis.fetch(request) });
  return client;
}
