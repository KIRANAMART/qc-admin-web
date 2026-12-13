// Next.js 16 "proxy" (the old middleware.ts). Runs before every page and /api request.
//
// Every response (KAN-57):
// - X-Request-Id: kept from the caller or generated, also passed on to route handlers,
//   so one id can be followed through logs and later to the backend.
// - Security headers (src/lib/security/headers.ts).
//
// Login brute-force guard (KAN-57): POST /api/auth/login is limited per client IP here and
// per email/mobile in the route; over the limit -> 429 + Retry-After.
//
// Route protection (KAN-55):
// - /dashboard/* without an access cookie -> /api/auth/refresh?next=<page>, which either
//   rotates the session (refresh cookie still valid) and returns to the page, or ends at
//   /login?next=<page>. The refresh cookie is scoped to /api/auth, so only that route sees it.
// - /api/* (except /api/auth/* and /api/health) without a session -> 401 JSON
// - /api/health is public: the Docker/Kubernetes health probe has no session (KAN-60)
// - /login with a session -> /dashboard/overview
// This only checks that the cookie exists; the dashboard pages verify the token and the
// user's permissions themselves (lib/rbac/guard.ts, defence in depth).
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { ACCESS_COOKIE } from '@/lib/auth/config';
import { requestIdFrom, securityHeaders } from '@/lib/security/headers';
import { clientIp, loginIpLimiter, tooManyRequests } from '@/lib/security/rate-limit';

const PUBLIC_API_PREFIX = '/api/auth/';
const LOGIN_API = '/api/auth/login';
const HEALTH_API = '/api/health';

export function proxy(req: NextRequest) {
  const requestId = requestIdFrom(req.headers);
  const res = route(req, requestId);
  res.headers.set('X-Request-Id', requestId);
  for (const [name, value] of Object.entries(securityHeaders())) res.headers.set(name, value);
  return res;
}

function route(req: NextRequest, requestId: string): NextResponse {
  const { pathname, search } = req.nextUrl;
  const hasAccess = req.cookies.has(ACCESS_COOKIE);
  const forward = () => {
    const headers = new Headers(req.headers);
    headers.set('x-request-id', requestId);
    return NextResponse.next({ request: { headers } });
  };

  if (req.method === 'POST' && pathname === LOGIN_API) {
    const limit = loginIpLimiter.hit(clientIp(req.headers));
    if (!limit.allowed) return tooManyRequests(limit.retryAfter);
  }

  if (pathname.startsWith('/api/')) {
    if (pathname.startsWith(PUBLIC_API_PREFIX) || pathname === HEALTH_API || hasAccess) {
      return forward();
    }
    return NextResponse.json({ message: 'Unauthenticated' }, { status: 401 });
  }

  if (pathname === '/login') {
    return hasAccess ? NextResponse.redirect(new URL('/dashboard/overview', req.url)) : forward();
  }

  if (pathname === '/' || pathname.startsWith('/dashboard')) {
    if (hasAccess) return forward();
    const next = pathname === '/' ? '/dashboard/overview' : `${pathname}${search}`;
    const target = new URL('/api/auth/refresh', req.url);
    target.searchParams.set('next', next);
    return NextResponse.redirect(target);
  }

  return forward();
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)'
  ]
};
