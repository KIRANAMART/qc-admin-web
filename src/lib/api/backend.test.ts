// KAN-46 AC 1: admin installs @kiranamart/api-admin and calls health with full types.
import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import { adminApiBaseUrl, createBackendClient } from './backend';

describe('backend client (@kiranamart/api-admin)', () => {
  it('builds the /admin/v1 base URL from ADMIN_API_URL', () => {
    expect(adminApiBaseUrl({ ADMIN_API_URL: 'http://localhost:8001/' })).toBe(
      'http://localhost:8001/admin/v1'
    );
    expect(adminApiBaseUrl({})).toBe('http://localhost:8001/admin/v1');
  });

  it('calls GET /health with typed data', async () => {
    const fetchMock = vi.fn(async (request: Request) => {
      expect(request.method).toBe('GET');
      expect(request.url).toBe('http://api.test/admin/v1/health');
      return Response.json({ status: 'ok' });
    });
    const api = createBackendClient({
      env: { ADMIN_API_URL: 'http://api.test' },
      fetch: fetchMock
    });

    const { data, error } = await api.GET('/health');

    expect(error).toBeUndefined();
    expect(data).toEqual({ status: 'ok' });
    expect(fetchMock).toHaveBeenCalledOnce();

    // Full types from the OpenAPI contract: `status` is the literal "ok", not `any`.
    expectTypeOf(data).toEqualTypeOf<{ status: 'ok' } | undefined>();
  });

  it('rejects paths that are not in the contract at compile time', () => {
    const api = createBackendClient({ fetch: async () => Response.json({}) });
    const callUnknownPath = () =>
      // @ts-expect-error /does-not-exist is not an /admin/v1 endpoint (pnpm typecheck fails if it ever is)
      api.GET('/does-not-exist');

    expect(typeof callUnknownPath).toBe('function');
  });
});
