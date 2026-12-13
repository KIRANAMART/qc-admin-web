import { NextResponse } from 'next/server';

/**
 * Redirect to a path on this site with a relative Location header.
 *
 * NextResponse.redirect(new URL(path, req.url)) would use the address the server listens on
 * (http://0.0.0.0:3000 in Docker/Kubernetes), not the URL in the browser, so the browser would
 * be sent to an address it can't open (KAN-60). A relative Location keeps the browser's own
 * scheme, host and port. Only same-site paths: callers pass a path checked by safeNextPath.
 */
export function redirectTo(path: string, status: 302 | 303 | 307 = 307): NextResponse {
  if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
    throw new Error(`redirectTo only accepts a same-site path, got "${path}"`);
  }
  return new NextResponse(null, { status, headers: { Location: path } });
}
