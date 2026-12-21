import { describe, expect, it, vi } from 'vitest';
import { forwardToBackend } from './forward-to-backend';

const env = { ADMIN_API_URL: 'http://backend.test' };
const withSession = (
  init: RequestInit = {},
  url = 'http://admin.test/api/backend/admin/v1/health?x=1'
) =>
  new Request(url, {
    ...init,
    headers: { cookie: 'other=1; qc_admin_at=token-123', ...init.headers }
  });

describe('forwardToBackend', () => {
  it('without a session cookie returns 401 problem+json and does not call the backend', async () => {
    const fetch = vi.fn();
    const res = await forwardToBackend(
      new Request('http://admin.test/api/backend/admin/v1/health'),
      ['admin', 'v1', 'health'],
      { env, fetch }
    );
    expect(res.status).toBe(401);
    expect(res.headers.get('content-type')).toBe('application/problem+json');
    expect(await res.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('forwards to ADMIN_API_URL/admin/v1 with the Bearer token, query and request id', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        Response.json({ status: 'ok' }, { headers: { 'x-request-id': 'req_up' } })
      );
    const res = await forwardToBackend(withSession(), ['admin', 'v1', 'health'], {
      env,
      fetch,
      requestId: 'req_abc'
    });
    const [url, init] = fetch.mock.calls[0];
    expect(String(url)).toBe('http://backend.test/admin/v1/health?x=1');
    const headers = init.headers as Headers;
    expect(headers.get('authorization')).toBe('Bearer token-123');
    expect(headers.get('x-request-id')).toBe('req_abc');
    expect(headers.get('cookie')).toBeNull();
    expect(res.status).toBe(200);
    expect(res.headers.get('x-request-id')).toBe('req_up');
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('passes the browser IP and device on for the audit log (KAN-173)', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({}));
    await forwardToBackend(
      withSession({
        headers: {
          'x-forwarded-for': '203.0.113.7, 10.42.0.9',
          'user-agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0'
        }
      }),
      ['admin', 'v1', 'access', 'roles'],
      { env, fetch }
    );
    const headers = fetch.mock.calls[0][1].headers as Headers;
    expect(headers.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(headers.get('user-agent')).toBe('Mozilla/5.0 (Windows NT 10.0) Chrome/131.0');
  });

  it('sends the body for writes', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    await forwardToBackend(
      withSession({
        method: 'POST',
        body: '{"name":"Atta"}',
        headers: { 'content-type': 'application/json' }
      }),
      ['admin', 'v1', 'catalog', 'products'],
      { env, fetch }
    );
    const init = fetch.mock.calls[0][1];
    expect(init.method).toBe('POST');
    expect(new TextDecoder().decode(init.body)).toBe('{"name":"Atta"}');
  });

  it('passes a backend 401 straight through (the browser then logs out)', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        Response.json(
          { status: 401, code: 'UNAUTHENTICATED' },
          { status: 401, headers: { 'content-type': 'application/problem+json' } }
        )
      );
    const res = await forwardToBackend(withSession(), ['admin', 'v1', 'health'], { env, fetch });
    expect(res.status).toBe(401);
    expect(res.headers.get('content-type')).toBe('application/problem+json');
  });

  it('only reaches the admin/v1 group', async () => {
    const fetch = vi.fn();
    for (const path of [
      ['customer', 'v1', 'health'],
      ['admin', 'v2', 'health'],
      ['admin', 'v1'],
      ['admin', 'v1', '..', 'x']
    ]) {
      const res = await forwardToBackend(withSession(), path, { env, fetch });
      expect(res.status).toBe(404);
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('returns 502 BACKEND_UNAVAILABLE when the backend cannot be reached', async () => {
    const fetch = vi.fn().mockRejectedValue(new TypeError('connect ECONNREFUSED'));
    const res = await forwardToBackend(withSession(), ['admin', 'v1', 'health'], { env, fetch });
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ code: 'BACKEND_UNAVAILABLE' });
  });
});
