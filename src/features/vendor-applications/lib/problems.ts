import { ApiError } from '@/lib/api/api-error';

export interface Problem {
  message: string;
  requestId?: string;
}

/** The page shows an older state than the backend has: reload before doing anything else. */
const OUTDATED = new Set([
  'VENDOR_APPLICATION_ALREADY_DECIDED',
  'VENDOR_APPLICATION_WAITING_FOR_VENDOR',
  'VENDOR_APPLICATION_SENT_AGAIN'
]);

export const isOutdated = (error: unknown): error is ApiError =>
  error instanceof ApiError && OUTDATED.has(error.code);

/** What a dialog shows. `failed` is for network and server errors, which have no useful text. */
export function toProblem(error: unknown, failed: string): Problem {
  if (!(error instanceof ApiError)) return { message: failed };
  const firstField = Object.values(error.fieldErrors)[0]?.[0];
  return {
    message: error.isRetryable ? failed : (firstField ?? error.message),
    requestId: error.requestId
  };
}
