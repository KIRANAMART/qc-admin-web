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
  /** Role names for display, e.g. "Super admin" (backend users can have several). */
  roleLabel?: string;
  /** Where the user may work, for the header menu: "All cities", "1 city", "3 stores". */
  scopeLabel?: string;
  /** Widest place the user may work: every city, picked cities, or picked stores. */
  scopeLevel?: 'platform' | 'city' | 'stores';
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

export interface ResetPasswordInput {
  token: string;
  password: string;
  passwordConfirmation: string;
}

/**
 * One adapter per auth backend (KAN-55, KAN-164): `mock` for local work and tests,
 * `laravel` for qc-backend /admin/v1/auth. Failures throw `AuthError` (lib/auth/errors.ts)
 * with the same codes in both, so nothing else in the app changes with AUTH_MODE.
 */
export interface AuthAdapter {
  /**
   * `identifier` is an email address or a 10-digit mobile number; `remember` keeps the
   * session for 30 days instead of 8 hours idle. Throws AuthError INVALID_CREDENTIALS,
   * ACCOUNT_LOCKED, RATE_LIMITED or SERVER_ERROR.
   */
  login(identifier: string, password: string, remember: boolean): Promise<LoginResult>;
  /** Returns the user for a valid access token, or null. */
  getUser(accessToken: string): Promise<SessionUser | null>;
  /** Rotates tokens. Returns null when the refresh token is invalid, reused or expired. */
  refresh(refreshToken: string): Promise<LoginResult | null>;
  /** Revokes the session on the backend (no-op for the mock). */
  logout(accessToken: string | undefined): Promise<void>;
  /** Sends a reset link if the account exists. Same result either way (no account hints). */
  forgotPassword(email: string): Promise<void>;
  /** Sets a new password. Throws RESET_TOKEN_INVALID or VALIDATION_FAILED. */
  resetPassword(input: ResetPasswordInput): Promise<void>;
}
