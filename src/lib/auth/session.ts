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
 *
 * The Origin is compared with the host the browser used (Host, or X-Forwarded-Host behind
 * an ingress), not with req.nextUrl: in Docker/Kubernetes Next builds req.nextUrl from the
 * address it listens on (http://0.0.0.0:3000), which never matches the browser (KAN-60).
 * A cross-site page can't set Host, and can't send X-Forwarded-Host or a JSON body
 * without a CORS preflight, which this app never allows.
 */
export function isSameOriginJson(req: NextRequest): boolean {
  const contentType = req.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return false;
  const origin = req.headers.get('origin');
  const host = requestHost(req.headers);
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** The host (with port) the browser sent the request to. */
function requestHost(headers: Headers): string | null {
  const forwarded = headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  return forwarded || headers.get('host');
}
