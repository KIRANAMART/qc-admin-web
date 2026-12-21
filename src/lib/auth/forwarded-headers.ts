// KAN-170: headers the admin web passes on when it calls the backend auth API for a browser.
// The backend sees the admin web pod (through Kong) as its client, so without these every
// staff login would share one IP for the backend's per-IP limits, lockout logs and sessions.
// The backend trusts X-Forwarded-For only from the cluster network (TRUSTED_PROXIES).
// KAN-173: the browser's User-Agent goes along too, so the audit log shows the staff member's
// device instead of "node". The BFF proxy (forward-to-backend.ts) sends the same headers.
import { headers } from 'next/headers';
import { clientIp } from '@/lib/security/rate-limit';

/** X-Forwarded-For (browser IP), User-Agent and X-Request-Id of the request being handled, if any. */
export function forwardedHeadersFrom(incoming: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  const ip = clientIp(incoming);
  if (ip !== 'unknown') out['X-Forwarded-For'] = ip;
  const userAgent = incoming.get('user-agent');
  if (userAgent) out['User-Agent'] = userAgent.slice(0, 255);
  const requestId = incoming.get('x-request-id');
  if (requestId) out['X-Request-Id'] = requestId;
  return out;
}

/** Same, read from the current route handler / server component request. */
export async function currentForwardedHeaders(): Promise<Record<string, string>> {
  try {
    return forwardedHeadersFrom(await headers());
  } catch {
    // Outside a request (unit tests, build time): nothing to forward.
    return {};
  }
}
