import { describe, expect, it } from 'vitest';
import { securityHeaders, requestIdFrom } from './headers';
import { RateLimiter, clientIp, tooManyRequests } from './rate-limit';

describe('RateLimiter', () => {
  it('allows the limit, blocks the next hit, and resets after the window', () => {
    const limiter = new RateLimiter(3, 60_000);
    const t = 1_000_000;
    expect([1, 2, 3].map(() => limiter.hit('ip', t).allowed)).toEqual([true, true, true]);
    const blocked = limiter.hit('ip', t + 10_000);
    expect(blocked).toEqual({ allowed: false, remaining: 0, retryAfter: 50 });
    expect(limiter.hit('other-ip', t).allowed).toBe(true);
    expect(limiter.hit('ip', t + 60_000).allowed).toBe(true);
  });

  it('keeps memory bounded', () => {
    const limiter = new RateLimiter(1, 60_000, 2);
    limiter.hit('a', 0);
    limiter.hit('b', 0);
    limiter.hit('c', 0);
    // 'a' was evicted, so it starts a fresh window
    expect(limiter.hit('a', 0).allowed).toBe(true);
  });

  it('returns 429 with Retry-After and a JSON message', async () => {
    const res = tooManyRequests(42);
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('42');
    expect(await res.json()).toMatchObject({ code: 'RATE_LIMITED', retry_after: 42 });
  });

  it('reads the first X-Forwarded-For hop as the client IP', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }))).toBe(
      '203.0.113.7'
    );
    expect(clientIp(new Headers())).toBe('unknown');
  });
});

describe('security headers', () => {
  it('sets the basics everywhere and HSTS only on real environments', () => {
    expect(securityHeaders('local')).toMatchObject({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY'
    });
    expect(securityHeaders('local')['Strict-Transport-Security']).toBeUndefined();
    expect(securityHeaders('production')['Strict-Transport-Security']).toContain('max-age');
  });

  it('keeps a sane incoming request id and replaces a bad one', () => {
    expect(requestIdFrom(new Headers({ 'x-request-id': 'abc-12345' }))).toBe('abc-12345');
    expect(requestIdFrom(new Headers({ 'x-request-id': 'bad id <script>' }))).toMatch(
      /^[0-9a-f-]{36}$/
    );
  });
});
