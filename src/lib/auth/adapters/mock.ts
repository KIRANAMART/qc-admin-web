// Mock auth adapter for local development until the backend auth API exists.
// Credentials from env (never committed). Not allowed when APP_ENV=production.
// - MOCK_ADMIN_EMAIL / MOCK_ADMIN_PHONE sign in as Super Admin.
// - <role>@kiranamart.local (e.g. store_manager@kiranamart.local) signs in as that role,
//   with the same MOCK_ADMIN_PASSWORD, so every role's sidebar can be tried (KAN-57).
// - Reset password (KAN-164): token `expired` shows the link-expired screen, reusing
//   MOCK_ADMIN_PASSWORD shows the "used recently" error, anything else succeeds.

import { MOCK_ROLE_PERMISSIONS } from '@/lib/rbac/roles.mock';
import { ACCESS_TTL_SECONDS, REFRESH_TTL_SECONDS } from '../config';
import { AuthError } from '../errors';
import { signToken, verifyToken } from '../token';
import {
  ADMIN_ROLES,
  type AdminRole,
  type AuthAdapter,
  type LoginResult,
  type SessionUser
} from '../types';

const ID_PREFIX = 'mock-';
const ROLE_EMAIL_DOMAIN = 'kiranamart.local';

const roleTitle = (role: AdminRole) =>
  role
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const MOCK_SCOPES: Partial<Record<AdminRole, Pick<SessionUser, 'scopeLabel' | 'scopeLevel'>>> = {
  city_head: { scopeLabel: '1 city', scopeLevel: 'city' },
  store_manager: { scopeLabel: '1 store', scopeLevel: 'stores' }
};

function mockUser(role: AdminRole): SessionUser {
  return {
    id: `${ID_PREFIX}${role}`,
    name: `Mock ${roleTitle(role)}`,
    email:
      role === 'super_admin'
        ? (process.env.MOCK_ADMIN_EMAIL ?? `admin@${ROLE_EMAIL_DOMAIN}`)
        : `${role}@${ROLE_EMAIL_DOMAIN}`,
    role,
    permissions: [...MOCK_ROLE_PERMISSIONS[role]],
    ...(MOCK_SCOPES[role] ?? { scopeLabel: 'All cities', scopeLevel: 'platform' })
  };
}

/** The role a login identifier (email or phone) belongs to, if any. */
function roleFor(identifier: string): AdminRole | null {
  const id = identifier.trim().toLowerCase();
  const phone = process.env.MOCK_ADMIN_PHONE ?? '';
  if (id === mockUser('super_admin').email.toLowerCase() || (phone !== '' && id === phone)) {
    return 'super_admin';
  }
  return ADMIN_ROLES.find((role) => role !== 'super_admin' && id === mockUser(role).email) ?? null;
}

/** The mock user a token subject points at, if it is a known role. */
function userFromSubject(sub: unknown): SessionUser | null {
  if (typeof sub !== 'string' || !sub.startsWith(ID_PREFIX)) return null;
  const role = sub.slice(ID_PREFIX.length) as AdminRole;
  return ADMIN_ROLES.includes(role) ? mockUser(role) : null;
}

/** Compares in constant time so the mock does not leak password length/prefix timing. */
function safeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

async function issue(user: SessionUser): Promise<LoginResult> {
  const now = Math.floor(Date.now() / 1000);
  const accessExpiresAt = now + ACCESS_TTL_SECONDS;
  const refreshExpiresAt = now + REFRESH_TTL_SECONDS;
  return {
    user,
    tokens: {
      accessToken: await signToken({
        sub: user.id,
        typ: 'access',
        exp: accessExpiresAt,
        jti: crypto.randomUUID()
      }),
      accessExpiresAt,
      refreshToken: await signToken({
        sub: user.id,
        typ: 'refresh',
        exp: refreshExpiresAt,
        jti: crypto.randomUUID()
      }),
      refreshExpiresAt
    }
  };
}

export const mockAuthAdapter: AuthAdapter = {
  async login(identifier, password) {
    const expectedPassword = process.env.MOCK_ADMIN_PASSWORD;
    if (!expectedPassword) {
      throw new Error('MOCK_ADMIN_PASSWORD is not set. Add it to .env.local (see .env.example).');
    }
    const role = roleFor(identifier);
    const passwordMatches = safeEqual(password, expectedPassword);
    if (!role || !passwordMatches) {
      throw new AuthError('INVALID_CREDENTIALS', { message: 'Email or password is incorrect.' });
    }
    return issue(mockUser(role));
  },

  async getUser(accessToken) {
    const payload = await verifyToken(accessToken, 'access');
    return payload ? userFromSubject(payload.sub) : null;
  },

  async refresh(refreshToken) {
    const payload = await verifyToken(refreshToken, 'refresh');
    const user = payload ? userFromSubject(payload.sub) : null;
    return user ? issue(user) : null;
  },

  async logout() {
    // Stateless mock: clearing the cookies is enough.
  },

  async forgotPassword() {
    // No email in mock mode: the screen shows the same "Check your email" message.
  },

  async resetPassword({ token, password }) {
    if (token === 'expired') throw new AuthError('RESET_TOKEN_INVALID');
    if (password === process.env.MOCK_ADMIN_PASSWORD) {
      throw new AuthError('VALIDATION_FAILED', {
        fields: { password: "Choose a password you haven't used recently." }
      });
    }
  }
};
