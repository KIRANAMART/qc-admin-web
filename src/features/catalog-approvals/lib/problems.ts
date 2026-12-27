import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';

/** The page shows an older state than the backend has: reload before doing anything else. */
const OUTDATED = new Set(['PRODUCT_REQUEST_ALREADY_DECIDED', 'PRODUCT_REQUEST_WITHDRAWN']);

export const isOutdated = (error: unknown): error is ApiError =>
  error instanceof ApiError && OUTDATED.has(error.code);

/** First line of the banner; the second one ("Nothing you did was saved") is always the same. */
export function outdatedText({ code, details }: ApiError): string {
  if (code === 'PRODUCT_REQUEST_WITHDRAWN') return 'The vendor withdrew this request.';
  const by = typeof details.decided_by === 'string' ? details.decided_by : 'Someone else';
  return `${by} already decided this request.`;
}

/** What a dialog shows after a refused decision; null when it is dealt with somewhere else. */
export function decisionProblem(
  error: unknown,
  {
    failed,
    onOutdated
  }: {
    /** For network and server errors, which have no useful text. */
    failed: string;
    /** Someone else was first: the page must be loaded again. */
    onOutdated: (text: string) => void;
  }
): Problem | null {
  if (error instanceof ApiError && error.status === 401) {
    // Renews the session or signs out, like every other write.
    void handleApiError(error, undefined, 'mutation');
    return null;
  }
  if (isOutdated(error)) {
    onOutdated(outdatedText(error));
    return null;
  }
  return toProblem(error, failed);
}
