// One error type for every backend failure (KAN-58). The backend answers errors as
// RFC 9457 problem+json with `code` and `request_id` (KAN-72, doc 07); this keeps those
// fields so screens can show a useful message and support can trace the request.

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
  request_id?: string;
  /** Laravel sends a list of { field, message } (KAN-72); older shapes use a map. */
  errors?: Record<string, string[]> | { field: string; message: string }[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  /** Field errors from 400 VALIDATION_FAILED, keyed by field name. */
  readonly fieldErrors: Record<string, string[]>;
  /** The whole problem body: some codes add facts, e.g. `changed_by` or `products`. Check the type. */
  readonly details: Readonly<Record<string, unknown>>;

  constructor(status: number, problem: ProblemDetails = {}, requestId?: string) {
    super(problem.detail ?? problem.title ?? defaultMessage(status));
    this.name = 'ApiError';
    this.status = status;
    this.code = problem.code ?? (status === 0 ? 'NETWORK_ERROR' : `HTTP_${status}`);
    this.requestId = problem.request_id ?? requestId;
    this.fieldErrors = toFieldErrors(problem.errors);
    this.details = { ...problem };
  }

  /** Builds an ApiError from a failed response and the body openapi-fetch already parsed. */
  static fromResponse(response: Response, body: unknown): ApiError {
    const problem = isProblem(body) ? body : {};
    return new ApiError(
      response.status,
      problem,
      response.headers.get('x-request-id') ?? undefined
    );
  }

  /** Server errors and network failures may succeed on retry; 4xx never will. */
  get isRetryable(): boolean {
    return this.status === 0 || this.status >= 500;
  }
}

function toFieldErrors(errors: ProblemDetails['errors']): Record<string, string[]> {
  if (!Array.isArray(errors)) return errors ?? {};
  const map: Record<string, string[]> = {};
  for (const { field, message } of errors) (map[field] ??= []).push(message);
  return map;
}

function isProblem(body: unknown): body is ProblemDetails {
  return typeof body === 'object' && body !== null && !Array.isArray(body);
}

function defaultMessage(status: number): string {
  if (status === 0) return 'Could not reach the server. Check your connection.';
  if (status === 401) return 'Your session has ended. Please sign in again.';
  if (status === 403) return "You don't have access to this.";
  if (status === 404) return 'Not found.';
  if (status === 429) return 'Too many requests. Please wait a moment.';
  if (status >= 500) return 'Something went wrong on the server. Please try again.';
  return `Request failed (${status}).`;
}
