import { loginRequestSchema } from '@/features/auth/schemas/login';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { AuthError } from '@/lib/auth/errors';
import { authErrorResponse, isSameOriginJson, setSessionCookies } from '@/lib/auth/session';
import { loginIdentifierLimiter, tooManyRequests } from '@/lib/security/rate-limit';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  if (!isSameOriginJson(req)) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const parsed = loginRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: 'Invalid input' }, { status: 422 });
  }
  const { identifier, password, remember } = parsed.data;

  // Brute-force guard per account, on top of the per-IP limit in proxy.ts (KAN-57)
  const limit = loginIdentifierLimiter.hit(identifier.toLowerCase());
  if (!limit.allowed) return tooManyRequests(limit.retryAfter);

  try {
    const result = await getAuthAdapter().login(identifier, password, remember);
    const res = NextResponse.json({ user: result.user });
    setSessionCookies(res, result.tokens, remember);
    return res;
  } catch (error) {
    // Same message for unknown user and wrong password (no account enumeration).
    if (error instanceof AuthError) return authErrorResponse(error);
    throw error;
  }
}
