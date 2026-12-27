import type { ImportJob } from '../types';

const CHECK_HOURS = 24;

type Counts = ImportJob['counts'];

/** Products the import saves: new ones and changed ones. */
export const toImport = ({ new: added, changed }: Counts) => added + changed;

/** Not saved yet, after a stop or a problem of our own. */
export const notStarted = (counts: Counts) => Math.max(0, toImport(counts) - counts.saved);

/** The catalog may have changed since. The backend refuses it too. */
export const isCheckTooOld = (
  { status, checked_at: checkedAt }: Pick<ImportJob, 'status' | 'checked_at'>,
  now = Date.now()
) =>
  status === 'checked' &&
  checkedAt !== null &&
  now - Date.parse(checkedAt) > CHECK_HOURS * 3600 * 1000;

/** The import began, so some products may be saved. */
export const hasStarted = ({ started_at: startedAt }: Pick<ImportJob, 'started_at'>) =>
  startedAt !== null;

/** Number of the current step; 4 = all done. */
export function currentStep(job: Pick<ImportJob, 'status' | 'started_at'>): 2 | 3 | 4 {
  if (job.status === 'done') return 4;
  // Also after a stop or a problem: the import is not finished.
  return hasStarted(job) ? 3 : 2;
}
