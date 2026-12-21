import { AuthError, type AuthErrorBody } from '@/lib/auth/errors';

const KNOWN_CODES = new Set<AuthErrorBody['code']>([
  'INVALID_CREDENTIALS',
  'ACCOUNT_LOCKED',
  'RATE_LIMITED',
  'RESET_TOKEN_INVALID',
  'VALIDATION_FAILED'
]);

/**
 * POSTs JSON to one of our /api/auth/* route handlers (same origin; tokens travel only as
 * httpOnly cookies). Throws AuthError with the code the screens switch on; network failures
 * and unexpected answers become SERVER_ERROR with the request id when there is one.
 */
export async function postAuth(path: string, body: unknown): Promise<void> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  } catch {
    throw new AuthError('SERVER_ERROR');
  }
  if (res.ok) return;

  const data = (await res.json().catch(() => ({}))) as Partial<AuthErrorBody>;
  const requestId = data.request_id ?? res.headers.get('x-request-id') ?? undefined;
  const retryAfter = data.retry_after ?? (Number(res.headers.get('retry-after')) || undefined);
  const code = data.code && KNOWN_CODES.has(data.code) ? data.code : 'SERVER_ERROR';
  throw new AuthError(code, { message: data.message, retryAfter, requestId, fields: data.fields });
}

/** Mutation meta: these screens show their own errors, so the global toast handler skips them. */
export const OWN_ERRORS = { handlesOwnErrors: true } as const;
