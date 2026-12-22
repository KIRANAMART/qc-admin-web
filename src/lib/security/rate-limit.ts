import { NextResponse } from 'next/server';

// Small fixed-window rate limiter (KAN-57) for the admin's own BFF routes (login).
// It lives in this server instance's memory, so with several instances each one counts
// separately: it is a first line of defence. The backend (KAN-72, Redis) enforces the
// real shared limits.

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Seconds until the window resets (for the Retry-After header). */
  retryAfter: number;
}

type Window = { count: number; resetAt: number };

export class RateLimiter {
  private readonly windows = new Map<string, Window>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly maxKeys = 10_000
  ) {}

  hit(key: string, now = Date.now()): RateLimitResult {
    let window = this.windows.get(key);
    if (!window || window.resetAt <= now) {
      if (this.windows.size >= this.maxKeys) this.sweep(now);
      window = { count: 0, resetAt: now + this.windowMs };
      this.windows.set(key, window);
    }
    window.count += 1;
    return {
      allowed: window.count <= this.limit,
      remaining: Math.max(0, this.limit - window.count),
      retryAfter: Math.max(1, Math.ceil((window.resetAt - now) / 1000))
    };
  }

  /** Drops expired windows; if still full, the oldest key goes (memory stays bounded). */
  private sweep(now: number) {
    for (const [key, window] of this.windows) {
      if (window.resetAt <= now) this.windows.delete(key);
    }
    if (this.windows.size >= this.maxKeys) {
      const oldest = this.windows.keys().next().value;
      if (oldest !== undefined) this.windows.delete(oldest);
    }
  }
}

const perMinute = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

/** Login attempts per client IP per minute (checked in proxy.ts). */
export const loginIpLimiter = new RateLimiter(
  perMinute(process.env.LOGIN_RATE_LIMIT_PER_IP, 20),
  60_000
);

/** Login attempts per email/mobile per minute (checked in the login route). */
export const loginIdentifierLimiter = new RateLimiter(
  perMinute(process.env.LOGIN_RATE_LIMIT_PER_IDENTIFIER, 5),
  60_000
);

/** Address searches per staff user per minute: every one is a paid Google call (KAN-268). */
export const addressSearchLimiter = new RateLimiter(20, 60_000);

/** Client IP as seen through the proxy chain (first X-Forwarded-For hop). */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || headers.get('x-real-ip') || 'unknown';
}

/** 429 in the same shape as the other /api/auth errors (lib/auth/errors.ts), with Retry-After. */
export function tooManyRequests(retryAfter: number): NextResponse {
  return NextResponse.json(
    {
      code: 'RATE_LIMITED',
      message: 'Too many attempts. Try again later.',
      retry_after: retryAfter
    },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } }
  );
}
