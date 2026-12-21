// Auth failures every adapter reports the same way (KAN-164), so the route handlers and
// screens don't care whether the mock or the Laravel backend answered.
// Codes follow the backend's problem+json codes (qc-backend docs/staff-auth.md).

export type AuthErrorCode =
  /** Wrong or unknown email/mobile/password. Disabled staff get this too (no account hints). */
  | 'INVALID_CREDENTIALS'
  /** 5 wrong passwords: locked for 15 minutes (`retryAfter` seconds). */
  | 'ACCOUNT_LOCKED'
  /** Too many attempts (`retryAfter` seconds). */
  | 'RATE_LIMITED'
  /** Reset link used, expired or unknown. */
  | 'RESET_TOKEN_INVALID'
  /** Field errors from the backend (e.g. password used recently). */
  | 'VALIDATION_FAILED'
  /** Network failure or 5xx. */
  | 'SERVER_ERROR';

const STATUS: Record<AuthErrorCode, number> = {
  INVALID_CREDENTIALS: 401,
  ACCOUNT_LOCKED: 423,
  RATE_LIMITED: 429,
  RESET_TOKEN_INVALID: 410,
  VALIDATION_FAILED: 422,
  SERVER_ERROR: 502
};

export interface AuthErrorBody {
  code: AuthErrorCode;
  message: string;
  retry_after?: number;
  request_id?: string;
  /** Field name -> first message. */
  fields?: Record<string, string>;
}

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly retryAfter?: number;
  readonly requestId?: string;
  readonly fields: Record<string, string>;

  constructor(
    code: AuthErrorCode,
    options: {
      message?: string;
      retryAfter?: number;
      requestId?: string;
      fields?: Record<string, string>;
    } = {}
  ) {
    super(options.message ?? code);
    this.name = 'AuthError';
    this.code = code;
    this.retryAfter = options.retryAfter;
    this.requestId = options.requestId;
    this.fields = options.fields ?? {};
  }

  /** HTTP status our own /api/auth/* routes answer with. */
  get status(): number {
    return STATUS[this.code];
  }

  toBody(): AuthErrorBody {
    return {
      code: this.code,
      message: this.message,
      ...(this.retryAfter !== undefined ? { retry_after: this.retryAfter } : {}),
      ...(this.requestId ? { request_id: this.requestId } : {}),
      ...(Object.keys(this.fields).length > 0 ? { fields: this.fields } : {})
    };
  }
}
