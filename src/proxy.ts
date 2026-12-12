// Route protection (KAN-55). Runs before every page and /api request.
// - /dashboard/* without an access cookie -> /api/auth/refresh?next=<page>, which either
//   rotates the session (refresh cookie still valid) and returns to the page, or ends at
//   /login?next=<page>. The refresh cookie is scoped to /api/auth, so only that route sees it.
// - /api/* (except /api/auth/*) without a session -> 401 JSON
// - /login with a session -> /dashboard/overview
// This only checks that the cookie exists; the dashboard layout and API handlers
// validate the token itself (defence in depth).
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { ACCESS_COOKIE } from '@/lib/auth/config';

const PUBLIC_API_PREFIX = '/api/auth/';

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasAccess = req.cookies.has(ACCESS_COOKIE);

  if (pathname.startsWith('/api/')) {
    if (pathname.startsWith(PUBLIC_API_PREFIX) || hasAccess) return NextResponse.next();
    return NextResponse.json({ message: 'Unauthenticated' }, { status: 401 });
  }

  if (pathname === '/login') {
    return hasAccess
      ? NextResponse.redirect(new URL('/dashboard/overview', req.url))
      : NextResponse.next();
  }

  if (pathname === '/' || pathname.startsWith('/dashboard')) {
    if (hasAccess) return NextResponse.next();
    const next = pathname === '/' ? '/dashboard/overview' : `${pathname}${search}`;
    const target = new URL('/api/auth/refresh', req.url);
    target.searchParams.set('next', next);
    return NextResponse.redirect(target);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)'
  ]
};
