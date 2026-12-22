// AUTH_MODE=laravel (KAN-164): staff login against qc-backend /admin/v1/auth (IAM-B1),
// through the generated client @kiranamart/api-admin. Server-side only; the browser
// only ever talks to our /api/auth/* route handlers and gets httpOnly cookies.
import type { components } from '@kiranamart/api-admin';
import { createBackendClient } from '@/lib/api/backend';
import { AuthError } from '../errors';
import { currentForwardedHeaders } from '../forwarded-headers';
import {
  ADMIN_ROLES,
  type AdminRole,
  type AuthAdapter,
  type LoginResult,
  type SessionUser
} from '../types';

type StaffProfile = components['schemas']['StaffProfileResource'];
type StaffTokens = components['schemas']['StaffTokensResource'];
type FetchFn = (request: Request) => Promise<Response>;

/** Backend role codes (IAM-B3 system roles) -> admin web role names where they differ. */
const ROLE_ALIASES: Record<string, AdminRole> = { support: 'support_agent' };

const roleTitle = (code: string) => {
  const words = code.split('_').join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * The role shown in the UI: the first known one in ADMIN_ROLES order (most powerful first).
 * Access never depends on it; pages check `permissions` (lib/rbac).
 */
function primaryRole(codes: string[]): AdminRole {
  const known = codes.map((code) => ROLE_ALIASES[code] ?? code);
  return ADMIN_ROLES.find((role) => known.includes(role)) ?? 'support_agent';
}

function scopeLabel(scope: StaffProfile['scope']): string {
  if (scope.level === 'platform') return 'All cities';
  const count = scope.level === 'city' ? scope.city_ids.length : scope.store_ids.length;
  const noun = scope.level === 'city' ? 'city' : 'store';
  const plural = noun === 'city' ? 'cities' : 'stores';
  return `${count} ${count === 1 ? noun : plural}`;
}

export function toSessionUser(profile: StaffProfile): SessionUser {
  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    role: primaryRole(profile.roles),
    roleLabel: profile.roles.length > 0 ? profile.roles.map(roleTitle).join(', ') : 'No role yet',
    permissions: profile.permissions,
    scopeLabel: scopeLabel(profile.scope),
    scopeLevel: profile.scope.level
  };
}

const unixSeconds = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

export function toLoginResult(tokens: StaffTokens): LoginResult {
  return {
    user: toSessionUser(tokens.user),
    tokens: {
      accessToken: tokens.access_token,
      accessExpiresAt: unixSeconds(tokens.access_token_expires_at),
      refreshToken: tokens.refresh_token,
      refreshExpiresAt: unixSeconds(tokens.refresh_token_expires_at)
    }
  };
}

interface Problem {
  code?: string;
  detail?: string;
  request_id?: string;
  errors?: { field: string; message: string }[] | Record<string, string[]>;
}

function fieldErrors(errors: Problem['errors']): Record<string, string> {
  if (!errors) return {};
  if (Array.isArray(errors)) {
    return Object.fromEntries(errors.map((e) => [e.field, e.message]));
  }
  return Object.fromEntries(
    Object.entries(errors).flatMap(([field, messages]) =>
      messages[0] ? [[field, messages[0]]] : []
    )
  );
}

/** Maps a failed backend response to the AuthError codes the screens know. */
export function toAuthError(response: Response, body: unknown): AuthError {
  const problem = (typeof body === 'object' && body !== null ? body : {}) as Problem;
  const retryAfter = Number(response.headers.get('retry-after')) || undefined;
  const requestId = problem.request_id ?? response.headers.get('x-request-id') ?? undefined;
  const base = { retryAfter, requestId };

  switch (problem.code) {
    case 'INVALID_CREDENTIALS':
    // Deactivated staff see the wrong-credentials text too (IAM-W1: no account hints).
    case 'ACCOUNT_DISABLED':
      return new AuthError('INVALID_CREDENTIALS', {
        ...base,
        message: 'Email or password is incorrect.'
      });
    case 'ACCOUNT_LOCKED':
      return new AuthError('ACCOUNT_LOCKED', { ...base, message: problem.detail });
    case 'RESET_TOKEN_INVALID':
      return new AuthError('RESET_TOKEN_INVALID', base);
    case 'VALIDATION_FAILED':
      return new AuthError('VALIDATION_FAILED', { ...base, fields: fieldErrors(problem.errors) });
  }
  if (response.status === 429) return new AuthError('RATE_LIMITED', base);
  return new AuthError('SERVER_ERROR', base);
}

type Result<T> = { data?: T; error?: unknown; response: Response };

/** Runs one backend call; network failures and non-2xx answers become AuthError. */
async function call<T>(request: Promise<Result<T>>): Promise<T> {
  let result: Result<T>;
  try {
    result = await request;
  } catch {
    throw new AuthError('SERVER_ERROR');
  }
  if (!result.response.ok) throw toAuthError(result.response, result.error);
  return result.data as T;
}

const bearer = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

interface LaravelAdapterOptions {
  fetch?: FetchFn;
  /** Browser IP + request id to pass to the backend (KAN-170); defaults to the current request. */
  forwardedHeaders?: () => Promise<Record<string, string>>;
}

export function createLaravelAuthAdapter(options: LaravelAdapterOptions = {}): AuthAdapter {
  const forwarded = options.forwardedHeaders ?? currentForwardedHeaders;
  const backendFetch: FetchFn = async (request) => {
    for (const [name, value] of Object.entries(await forwarded())) {
      if (!request.headers.has(name)) request.headers.set(name, value);
    }
    return (options.fetch ?? fetch)(request);
  };
  const api = () => createBackendClient({ fetch: backendFetch });

  return {
    async login(identifier, password, remember) {
      const body = await call(
        api().POST('/auth/login', { body: { identifier: identifier.trim(), password, remember } })
      );
      return toLoginResult(body.data);
    },

    async getUser(accessToken) {
      try {
        const body = await call(api().GET('/auth/me', bearer(accessToken)));
        return toSessionUser(body.data);
      } catch {
        return null;
      }
    },

    async refresh(refreshToken) {
      try {
        const body = await call(
          api().POST('/auth/refresh', { body: { refresh_token: refreshToken } })
        );
        return toLoginResult(body.data);
      } catch {
        return null;
      }
    },

    async logout(accessToken) {
      if (!accessToken) return;
      // Cookies are cleared by the route whatever happens here (IAM-W1).
      await call(api().POST('/auth/logout', bearer(accessToken))).catch(() => undefined);
    },

    async forgotPassword(email) {
      await call(api().POST('/auth/password/forgot', { body: { identifier: email } }));
    },

    async resetPassword({ token, password, passwordConfirmation }) {
      await call(
        api().POST('/auth/password/reset', {
          body: { token, password, password_confirmation: passwordConfirmation }
        })
      );
    }
  };
}

export const laravelAuthAdapter = createLaravelAuthAdapter();
