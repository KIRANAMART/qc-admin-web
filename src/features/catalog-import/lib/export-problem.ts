import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';

/** Why an export was not started; what the backend says, when that is useful. */
export const exportProblem = (error: unknown): Problem =>
  toProblem(error, 'The export was not started. Try again.');
