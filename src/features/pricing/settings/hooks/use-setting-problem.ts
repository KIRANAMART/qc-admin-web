import { useState } from 'react';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';

export type SettingProblem =
  /** Someone else saved first; `by` is null for the system. */
  | { kind: 'conflict'; by: string | null }
  /** Was a conflict: the new values are here, what was typed stays in the form. */
  | { kind: 'loaded' }
  | { kind: 'refused'; text: string; requestId?: string };

/** Why a setting was not saved. The same for fees, commission and cash on delivery. */
export function useSettingProblem(
  /** "The fees were" */
  subject: string
) {
  const [problem, setProblem] = useState<SettingProblem | null>(null);
  return {
    problem,
    clear: () => setProblem(null),
    loaded: () => setProblem({ kind: 'loaded' }),
    show: (error: unknown) => {
      if (error instanceof ApiError && error.code === 'SETTING_VERSION_CONFLICT') {
        const { changed_by: by } = error.details;
        return setProblem({ kind: 'conflict', by: typeof by === 'string' ? by : null });
      }
      // The session is over: the whole app deals with that.
      if (error instanceof ApiError && error.status === 401) return;
      const { message, requestId } = toProblem(error, `${subject} not saved. Try again.`);
      setProblem({ kind: 'refused', text: message, requestId });
    }
  };
}
