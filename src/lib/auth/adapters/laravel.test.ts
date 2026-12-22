import { describe, expect, it, vi } from 'vitest';
import { AuthError } from '../errors';
import { forwardedHeadersFrom } from '../forwarded-headers';
import { createLaravelAuthAdapter } from './laravel';

const profile = {
  id: '01JF0000000000000000000000',
  name: 'Anish Rai',
  email: 'anish@kiranamart.in',
  phone: '+919876543210',
  status: 'active',
  last_login_at: null,
  roles: ['city_head', 'support'],
  permissions: ['orders.list', 'orders.list.view'],
  scope: { level: 'city', city_ids: ['c1'], store_ids: [] }
};

const tokens = {
  token_type: 'Bearer',
  access_token: 'qcsa_access',
  access_token_expires_at: '2026-12-21T10:15:00Z',
  refresh_token: 'qcsr_refresh',
  refresh_token_expires_at: '2026-12-28T10:00:00Z',
  user: profile
};

/** A fake backend: one answer, and the requests it received. */
function backend(status: number, body: unknown, headers: Record<string, string> = {}) {
  const requests: Request[] = [];
  const fetch = vi.fn(async (request: Request) => {
    requests.push(request);
    return status === 204
      ? new Response(null, { status })
      : Response.json(body, { status, headers });
  });
  return {
    adapter: createLaravelAuthAdapter({ fetch, forwardedHeaders: async () => ({}) }),
    requests
  };
}

async function failure(promise: Promise<unknown>): Promise<AuthError> {
  const error = await promise.then(
    () => null,
    (e: unknown) => e
  );
  expect(error).toBeInstanceOf(AuthError);
  return error as AuthError;
}

describe('laravel auth adapter (KAN-164 -> qc-backend IAM-B1)', () => {
  it('logs in through /admin/v1/auth/login and maps tokens and profile', async () => {
    const { adapter, requests } = backend(200, { data: tokens });
    const result = await adapter.login(' anish@kiranamart.in ', 'Secret-pass-1', true);

    expect(requests[0]?.url).toBe('http://localhost:8001/admin/v1/auth/login');
    expect(await requests[0]?.json()).toEqual({
      identifier: 'anish@kiranamart.in',
      password: 'Secret-pass-1',
      remember: true
    });
    expect(result.tokens).toEqual({
      accessToken: 'qcsa_access',
      accessExpiresAt: Date.UTC(2026, 11, 21, 10, 15) / 1000,
      refreshToken: 'qcsr_refresh',
      refreshExpiresAt: Date.UTC(2026, 11, 28, 10, 0) / 1000
    });
    expect(result.user).toMatchObject({
      id: profile.id,
      role: 'city_head',
      roleLabel: 'City head, Support',
      scopeLabel: '1 city',
      scopeLevel: 'city',
      permissions: profile.permissions
    });
  });

  it.each([
    [401, 'INVALID_CREDENTIALS', 'INVALID_CREDENTIALS'],
    // Deactivated staff see the same text as a wrong password (no account hints).
    [403, 'ACCOUNT_DISABLED', 'INVALID_CREDENTIALS']
  ])('maps %s %s to %s', async (status, code, expected) => {
    const { adapter } = backend(status, { code, request_id: 'req_1' });
    const error = await failure(adapter.login('a@b.in', 'x', false));
    expect(error.code).toBe(expected);
  });

  it('keeps Retry-After for a locked account and for rate limits', async () => {
    const locked = backend(
      423,
      { code: 'ACCOUNT_LOCKED', detail: 'Locked' },
      { 'Retry-After': '900' }
    );
    expect(await failure(locked.adapter.login('a@b.in', 'x', false))).toMatchObject({
      code: 'ACCOUNT_LOCKED',
      retryAfter: 900
    });
    const limited = backend(429, { code: 'RATE_LIMITED' }, { 'Retry-After': '42' });
    expect(await failure(limited.adapter.login('a@b.in', 'x', false))).toMatchObject({
      code: 'RATE_LIMITED',
      retryAfter: 42
    });
  });

  it('turns a network failure or 5xx into SERVER_ERROR with the request id', async () => {
    const down = createLaravelAuthAdapter({
      fetch: vi.fn().mockRejectedValue(new TypeError('fetch failed')),
      forwardedHeaders: async () => ({})
    });
    expect((await failure(down.login('a@b.in', 'x', false))).code).toBe('SERVER_ERROR');
    const broken = backend(500, { code: 'INTERNAL_ERROR', request_id: 'req_9' });
    expect(await failure(broken.adapter.login('a@b.in', 'x', false))).toMatchObject({
      code: 'SERVER_ERROR',
      requestId: 'req_9'
    });
  });

  it('reads /auth/me with the bearer token, null when the token is refused', async () => {
    const ok = backend(200, {
      data: { ...profile, roles: [], scope: { level: 'platform', city_ids: [], store_ids: [] } }
    });
    const user = await ok.adapter.getUser('qcsa_access');
    expect(ok.requests[0]?.headers.get('authorization')).toBe('Bearer qcsa_access');
    expect(user).toMatchObject({ roleLabel: 'No role yet', scopeLabel: 'All cities' });
    expect(await backend(401, { code: 'UNAUTHENTICATED' }).adapter.getUser('bad')).toBeNull();
  });

  it('rotates the refresh token, null when it is invalid or reused', async () => {
    const ok = backend(200, { data: tokens });
    expect((await ok.adapter.refresh('qcsr_old'))?.tokens.refreshToken).toBe('qcsr_refresh');
    expect(await ok.requests[0]?.json()).toEqual({ refresh_token: 'qcsr_old' });
    expect(await backend(401, { code: 'REFRESH_TOKEN_REUSED' }).adapter.refresh('x')).toBeNull();
  });

  it('logout never throws (cookies are cleared anyway)', async () => {
    const down = backend(500, {});
    await expect(down.adapter.logout('qcsa_access')).resolves.toBeUndefined();
    expect(down.requests[0]?.headers.get('authorization')).toBe('Bearer qcsa_access');
  });

  it('forgot and reset password call the backend with its field names', async () => {
    const forgot = backend(202, {});
    await forgot.adapter.forgotPassword('anish@kiranamart.in');
    expect(await forgot.requests[0]?.json()).toEqual({ identifier: 'anish@kiranamart.in' });

    const reset = backend(204, null);
    await reset.adapter.resetPassword({ token: 't', password: 'P', passwordConfirmation: 'P' });
    expect(await reset.requests[0]?.json()).toEqual({
      token: 't',
      password: 'P',
      password_confirmation: 'P'
    });
  });

  it('maps reset errors: invalid link and a recently used password', async () => {
    const input = { token: 't', password: 'P', passwordConfirmation: 'P' };
    const expired = backend(400, { code: 'RESET_TOKEN_INVALID' });
    expect((await failure(expired.adapter.resetPassword(input))).code).toBe('RESET_TOKEN_INVALID');

    const reused = backend(400, {
      code: 'VALIDATION_FAILED',
      errors: [
        {
          field: 'password',
          message: 'Choose a password you have not used for your last 3 passwords.'
        }
      ]
    });
    expect(await failure(reused.adapter.resetPassword(input))).toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: { password: 'Choose a password you have not used for your last 3 passwords.' }
    });
  });

  it('passes the browser IP and request id on to the backend (KAN-170)', async () => {
    const requests: Request[] = [];
    const adapter = createLaravelAuthAdapter({
      fetch: async (request) => {
        requests.push(request);
        return Response.json({ data: tokens });
      },
      forwardedHeaders: async () =>
        forwardedHeadersFrom(
          new Headers({ 'x-forwarded-for': '203.0.113.7, 10.42.0.1', 'x-request-id': 'req_abc' })
        )
    });
    await adapter.login('anish@kiranamart.in', 'Secret-pass-1', false);
    expect(requests[0]?.headers.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(requests[0]?.headers.get('x-request-id')).toBe('req_abc');
  });

  it('forwards the browser User-Agent, cut to 255 characters (KAN-173)', () => {
    expect(forwardedHeadersFrom(new Headers({ 'user-agent': 'Firefox/133' }))).toEqual({
      'User-Agent': 'Firefox/133'
    });
    expect(
      forwardedHeadersFrom(new Headers({ 'user-agent': 'x'.repeat(400) }))['User-Agent']
    ).toHaveLength(255);
  });

  it('forwards nothing outside a request', () => {
    expect(forwardedHeadersFrom(new Headers())).toEqual({});
  });
});
