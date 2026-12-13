// Security headers added by proxy.ts to every page and API response (KAN-57).
// A Content-Security-Policy needs per-request nonces for Next's inline scripts; it comes
// with the deploy ticket (ADM-7) so it can be tested on the real domain.

export function securityHeaders(appEnv = process.env.APP_ENV): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin'
  };
  // HTTPS-only for a year, but never on localhost (it would stick in the browser)
  if (appEnv === 'production' || appEnv === 'staging') {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }
  return headers;
}

const REQUEST_ID = /^[A-Za-z0-9._-]{8,128}$/;

/** Keeps a caller's X-Request-Id if it looks sane (so one id follows a request), else a new one. */
export function requestIdFrom(headers: Headers): string {
  const incoming = headers.get('x-request-id');
  return incoming && REQUEST_ID.test(incoming) ? incoming : crypto.randomUUID();
}
