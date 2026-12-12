import { getAuthAdapter } from '@/lib/auth/adapters';
import { REFRESH_COOKIE, safeNextPath } from '@/lib/auth/config';
import { clearSessionCookies, isSameOriginJson, setSessionCookies } from '@/lib/auth/session';
import { NextRequest, NextResponse } from 'next/server';

/** Called by the session hook before the access token expires. */
export async function POST(req: NextRequest) {
  if (!isSameOriginJson(req)) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }
  const result = await rotate(req);
  const res = result
    ? NextResponse.json({ user: result.user })
    : NextResponse.json({ message: 'Unauthenticated' }, { status: 401 });
  if (result) setSessionCookies(res, result.tokens);
  else clearSessionCookies(res);
  return res;
}

/**
 * Used by the proxy when the access cookie has expired but the refresh cookie is still
 * there: rotate and send the user back to the page they wanted, or to /login.
 * A GET only ever extends the caller's own session, so it is safe to follow from a redirect.
 */
export async function GET(req: NextRequest) {
  const next = safeNextPath(req.nextUrl.searchParams.get('next'));
  const result = await rotate(req);
  if (!result) {
    const login = new URL('/login', req.url);
    login.searchParams.set('next', next);
    const res = NextResponse.redirect(login);
    clearSessionCookies(res);
    return res;
  }
  const res = NextResponse.redirect(new URL(next, req.url));
  setSessionCookies(res, result.tokens);
  return res;
}

async function rotate(req: NextRequest) {
  const token = req.cookies.get(REFRESH_COOKIE)?.value;
  return token ? getAuthAdapter().refresh(token) : null;
}
