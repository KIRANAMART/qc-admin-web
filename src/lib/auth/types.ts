// Shared auth types for the admin portal (KAN-55).
// The browser never sees tokens: only `SessionUser` comes back from /api/auth/me.

// Staff roles from doc 13 (Marketing arrives with R2 modules but exists already).
export type AdminRole =
  | 'super_admin'
  | 'admin'
  | 'city_head'
  | 'store_manager'
  | 'catalog_manager'
  | 'ops_executive'
  | 'finance'
  | 'support_agent'
  | 'marketing';

export const ADMIN_ROLES: readonly AdminRole[] = [
  'super_admin',
  'admin',
  'city_head',
  'store_manager',
  'catalog_manager',
  'ops_executive',
  'finance',
  'support_agent',
  'marketing'
];

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  /** Permission codes from the backend (mocked per role until M11), see lib/rbac. */
  permissions: string[];
}

export interface AuthTokens {
  accessToken: string;
  /** Unix seconds when the access token expires. */
  accessExpiresAt: number;
  refreshToken: string;
  /** Unix seconds when the refresh token expires. */
  refreshExpiresAt: number;
}

export interface LoginResult {
  user: SessionUser;
  tokens: AuthTokens;
}

/**
 * One adapter per auth backend. `mock` is used until the Laravel
 * /admin/v1/auth endpoints exist; then a `laravel` adapter implements the same
 * interface and nothing else in the app changes.
 */
export interface AuthAdapter {
  /** `identifier` is an email address or a 10-digit mobile number. Returns null on bad credentials. */
  login(identifier: string, password: string): Promise<LoginResult | null>;
  /** Returns the user for a valid access token, or null. */
  getUser(accessToken: string): Promise<SessionUser | null>;
  /** Rotates tokens. Returns null when the refresh token is invalid or expired. */
  refresh(refreshToken: string): Promise<LoginResult | null>;
  /** Revokes the session on the backend (no-op for the mock). */
  logout(accessToken: string | undefined): Promise<void>;
}
