// Typed client for the backend /admin/v1 API (KAN-46). Types come from @kiranamart/api-admin,
// generated from qc-backend's openapi/admin-v1.json: never write backend types or fetch calls by hand.
// Server-side only (route handlers, server components): ADMIN_API_URL is not exposed to the browser.
import { createAdminApiClient, type AdminApiClient } from '@kiranamart/api-admin';

type Env = Record<string, string | undefined>;

/** http://localhost:8001 + /admin/v1, without a trailing slash. */
export function adminApiBaseUrl(env: Env = process.env): string {
  const host = (env.ADMIN_API_URL ?? 'http://localhost:8001').replace(/\/+$/, '');
  return `${host}/admin/v1`;
}

export function createBackendClient(
  options: { env?: Env; fetch?: (request: Request) => Promise<Response> } = {}
): AdminApiClient {
  return createAdminApiClient({
    baseUrl: adminApiBaseUrl(options.env),
    ...(options.fetch ? { fetch: options.fetch } : {})
  });
}
