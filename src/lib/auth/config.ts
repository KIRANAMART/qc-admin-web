// Auth settings. Read only on the server (route handlers, proxy, server components).

export const ACCESS_COOKIE = 'qc_admin_at';
export const REFRESH_COOKIE = 'qc_admin_rt';
/** Set when "Remember me" was ticked, so a token refresh keeps the 30-day cookie (KAN-164). */
export const REMEMBER_COOKIE = 'qc_admin_rm';
/** The refresh and remember cookies are only sent to the /api/auth endpoints. */
export const REFRESH_COOKIE_PATH = '/api/auth';

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

export type AuthMode = 'mock' | 'laravel';

export function getAuthMode(): AuthMode {
  const mode = process.env.AUTH_MODE ?? 'mock';
  if (mode !== 'mock' && mode !== 'laravel') {
    throw new Error(`AUTH_MODE must be "mock" or "laravel", got "${mode}"`);
  }
  if (mode === 'mock' && process.env.APP_ENV === 'production') {
    throw new Error('AUTH_MODE=mock is not allowed when APP_ENV=production');
  }
  return mode;
}

export function getSessionSecret(): string {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      'AUTH_SESSION_SECRET is missing or shorter than 32 characters. Generate one with: openssl rand -base64 32'
    );
  }
  return secret;
}

/** Only allow redirects back into this app (blocks open redirects like ?next=https://evil.com). */
export function safeNextPath(
  next: string | null | undefined,
  fallback = '/dashboard/overview'
): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return fallback;
  }
  return next;
}
