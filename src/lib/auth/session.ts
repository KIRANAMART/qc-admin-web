// Server-side session helpers: cookies are httpOnly, so JavaScript in the browser
// can never read the tokens (and nothing goes to localStorage).

import { cookies } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';
import { getAuthAdapter } from './adapters';
import { ACCESS_COOKIE, REFRESH_COOKIE, REFRESH_COOKIE_PATH } from './config';
import type { AuthTokens, SessionUser } from './types';

const baseCookie = {
  httpOnly: true,
  // Browsers accept Secure cookies on http://localhost, so this stays on everywhere.
  secure: true,
  sameSite: 'lax' as const
};

export function setSessionCookies(res: NextResponse, tokens: AuthTokens): void {
  const now = Math.floor(Date.now() / 1000);
  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    ...baseCookie,
    path: '/',
    maxAge: tokens.accessExpiresAt - now
  });
  res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseCookie,
    path: REFRESH_COOKIE_PATH,
    maxAge: tokens.refreshExpiresAt - now
  });
}

export function clearSessionCookies(res: NextResponse): void {
  res.cookies.set(ACCESS_COOKIE, '', { ...baseCookie, path: '/', maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, '', { ...baseCookie, path: REFRESH_COOKIE_PATH, maxAge: 0 });
}

/** The signed-in user for server components and route handlers, or null. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  return token ? getAuthAdapter().getUser(token) : null;
}

/**
 * Basic CSRF guard for state-changing auth endpoints: the request must come from
 * this origin and carry JSON (a cross-site HTML form can do neither).
 */
export function isSameOriginJson(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  const contentType = req.headers.get('content-type') ?? '';
  return origin === req.nextUrl.origin && contentType.includes('application/json');
}
