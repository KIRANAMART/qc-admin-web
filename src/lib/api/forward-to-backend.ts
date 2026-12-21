// Server side of the browser client (KAN-58): forwards /api/backend/admin/v1/<path> to
// ADMIN_API_URL/admin/v1/<path> with the access token from the httpOnly cookie.
// Only the /admin/v1 group is reachable, and only safe headers go in either direction.
import { ACCESS_COOKIE } from '@/lib/auth/config';
import { forwardedHeadersFrom } from '@/lib/auth/forwarded-headers';
import { adminApiBaseUrl } from './backend';

type Env = Record<string, string | undefined>;

const REQUEST_HEADERS = ['accept', 'content-type', 'accept-language', 'idempotency-key'];
const RESPONSE_HEADERS = [
  'content-type',
  'x-request-id',
  'retry-after',
  'x-ratelimit-limit',
  'x-ratelimit-remaining'
];
const SAFE_SEGMENT = /^[A-Za-z0-9._~-]+$/;
const BODYLESS = new Set(['GET', 'HEAD']);

export interface ForwardOptions {
  env?: Env;
  fetch?: typeof fetch;
  /** X-Request-Id set by src/proxy.ts, so one id follows the call into the backend. */
  requestId?: string;
}

export async function forwardToBackend(
  req: Request,
  segments: string[],
  options: ForwardOptions = {}
): Promise<Response> {
  const token = readCookie(req.headers.get('cookie'), ACCESS_COOKIE);
  if (!token)
    return problem(401, 'UNAUTHENTICATED', 'Your session has ended. Please sign in again.');

  // The client's baseUrl is /api/backend/admin/v1, so the path must start with admin/v1.
  // Each segment must be a plain name: no "." or ".." that could climb out of /admin/v1.
  const [group, version, ...rest] = segments;
  const safe = rest.every((s) => SAFE_SEGMENT.test(s) && s !== '.' && s !== '..');
  if (group !== 'admin' || version !== 'v1' || rest.length === 0 || !safe) {
    return problem(404, 'NOT_FOUND', 'Not found.');
  }

  const url = new URL(`${adminApiBaseUrl(options.env)}/${rest.join('/')}`);
  url.search = new URL(req.url).search;

  const headers = new Headers({ Accept: 'application/json' });
  for (const name of REQUEST_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Browser IP + device for the backend's audit log and limits (KAN-173), as the auth calls do.
  for (const [name, value] of Object.entries(forwardedHeadersFrom(req.headers))) {
    headers.set(name, value);
  }
  headers.set('Authorization', `Bearer ${token}`);
  const requestId = options.requestId ?? req.headers.get('x-request-id');
  if (requestId) headers.set('X-Request-Id', requestId);

  let upstream: Response;
  try {
    upstream = await (options.fetch ?? fetch)(url, {
      method: req.method,
      headers,
      body: BODYLESS.has(req.method) ? undefined : await req.arrayBuffer(),
      cache: 'no-store',
      redirect: 'manual'
    });
  } catch {
    return problem(
      502,
      'BACKEND_UNAVAILABLE',
      'The backend is not reachable right now.',
      requestId
    );
  }

  const out = new Headers({ 'Cache-Control': 'no-store' });
  for (const name of RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

function readCookie(header: string | null, name: string): string | undefined {
  for (const part of header?.split(';') ?? []) {
    const [key, ...value] = part.trim().split('=');
    if (key === name && value.length) return decodeURIComponent(value.join('='));
  }
  return undefined;
}

function problem(
  status: number,
  code: string,
  detail: string,
  requestId?: string | null
): Response {
  return Response.json(
    { status, code, detail, ...(requestId ? { request_id: requestId } : {}) },
    {
      status,
      headers: { 'Content-Type': 'application/problem+json', 'Cache-Control': 'no-store' }
    }
  );
}
