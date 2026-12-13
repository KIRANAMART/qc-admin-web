import { loginSchema } from '@/features/auth/schemas';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { isSameOriginJson, setSessionCookies } from '@/lib/auth/session';
import { loginIdentifierLimiter, tooManyRequests } from '@/lib/security/rate-limit';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  if (!isSameOriginJson(req)) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: 'Invalid input' }, { status: 422 });
  }

  // Brute-force guard per account, on top of the per-IP limit in proxy.ts (KAN-57)
  const limit = loginIdentifierLimiter.hit(parsed.data.identifier.trim().toLowerCase());
  if (!limit.allowed) return tooManyRequests(limit.retryAfter);

  const result = await getAuthAdapter().login(parsed.data.identifier, parsed.data.password);
  if (!result) {
    // Same message for unknown user and wrong password (no account enumeration).
    return NextResponse.json({ message: 'Wrong email/mobile or password' }, { status: 401 });
  }

  const res = NextResponse.json({ user: result.user });
  setSessionCookies(res, result.tokens);
  return res;
}
