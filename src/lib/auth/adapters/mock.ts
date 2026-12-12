// Mock auth adapter for local development until the backend auth API exists.
// One admin user, credentials from env (never committed). Not allowed when APP_ENV=production.

import { ACCESS_TTL_SECONDS, REFRESH_TTL_SECONDS } from '../config';
import { signToken, verifyToken } from '../token';
import type { AuthAdapter, LoginResult, SessionUser } from '../types';

const MOCK_USER_ID = 'mock-super-admin';

function mockUser(): SessionUser {
  return {
    id: MOCK_USER_ID,
    name: 'Mock Super Admin',
    email: process.env.MOCK_ADMIN_EMAIL ?? 'admin@kiranamart.local',
    role: 'super_admin'
  };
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
    const user = mockUser();
    const phone = process.env.MOCK_ADMIN_PHONE ?? '';
    const idMatches =
      identifier.toLowerCase() === user.email.toLowerCase() ||
      (phone !== '' && identifier === phone);
    const passwordMatches = safeEqual(password, expectedPassword);
    return idMatches && passwordMatches ? issue(user) : null;
  },

  async getUser(accessToken) {
    const payload = await verifyToken(accessToken, 'access');
    return payload?.sub === MOCK_USER_ID ? mockUser() : null;
  },

  async refresh(refreshToken) {
    const payload = await verifyToken(refreshToken, 'refresh');
    return payload?.sub === MOCK_USER_ID ? issue(mockUser()) : null;
  },

  async logout() {
    // Stateless mock: clearing the cookies is enough.
  }
};
