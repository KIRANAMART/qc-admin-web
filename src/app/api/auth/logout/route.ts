import { getAuthAdapter } from '@/lib/auth/adapters';
import { ACCESS_COOKIE } from '@/lib/auth/config';
import { clearSessionCookies, isSameOriginJson } from '@/lib/auth/session';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  if (!isSameOriginJson(req)) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }
  // IAM-W1.3: even if the backend can't be reached, the cookies are cleared on this device.
  await getAuthAdapter()
    .logout(req.cookies.get(ACCESS_COOKIE)?.value)
    .catch((error: unknown) => console.error('logout: backend call failed', error));
  const res = NextResponse.json({ ok: true });
  clearSessionCookies(res);
  return res;
}
