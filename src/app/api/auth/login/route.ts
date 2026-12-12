import { loginSchema } from '@/features/auth/schemas';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { isSameOriginJson, setSessionCookies } from '@/lib/auth/session';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  if (!isSameOriginJson(req)) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: 'Invalid input' }, { status: 422 });
  }

  const result = await getAuthAdapter().login(parsed.data.identifier, parsed.data.password);
  if (!result) {
    // Same message for unknown user and wrong password (no account enumeration).
    return NextResponse.json({ message: 'Wrong email/mobile or password' }, { status: 401 });
  }

  const res = NextResponse.json({ user: result.user });
  setSessionCookies(res, result.tokens);
  return res;
}
