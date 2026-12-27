import { countOf, productsCount } from '@/features/catalog-masters/shared/lib/format';
import type { FileJob } from '../types';

export type FileTone = 'info' | 'success' | 'warning' | 'destructive' | 'outline';

type Job = Pick<
  FileJob,
  | 'kind'
  | 'status'
  | 'waiting_in_queue'
  | 'has_file'
  | 'has_error_file'
  | 'rows'
  | 'products'
  | 'problem'
>;

/** Somebody waits for it, so the page asks again every few seconds. */
export const isWorking = ({ status }: Pick<FileJob, 'status'>) =>
  status === 'checking' || status === 'running';

/** The files are deleted after 30 days, the line in the list stays for 90. */
export const isExpired = ({ kind, status, has_file: hasFile }: Job) =>
  kind === 'export' && status === 'done' && !hasFile;

export function fileStatus(job: Job): { label: string; tone: FileTone } {
  const { kind, status } = job;
  if (kind === 'import' && isWorking(job) && job.waiting_in_queue) {
    return { label: 'In queue', tone: 'outline' };
  }
  switch (status) {
    case 'uploading':
      return { label: 'Uploading', tone: 'info' };
    case 'checking':
      return { label: 'Checking', tone: 'info' };
    case 'checked':
      return { label: 'Waiting for you', tone: 'warning' };
    case 'running':
      return { label: kind === 'import' ? 'Running' : 'Preparing', tone: 'info' };
    case 'stopped':
      return { label: 'Stopped', tone: 'outline' };
    case 'cancelled':
      return { label: 'Cancelled', tone: 'outline' };
    case 'failed':
      return { label: 'Failed', tone: 'destructive' };
    case 'done':
      if (kind === 'import') {
        return job.has_error_file
          ? { label: 'Done, some left out', tone: 'warning' }
          : { label: 'Done', tone: 'success' };
      }
      return isExpired(job)
        ? { label: 'Expired', tone: 'outline' }
        : { label: 'Ready', tone: 'success' };
  }
}

const rowsText = (n: number) => countOf(n, 'row');

/** One line that says what came out of it. */
export function fileResult(job: Job): string {
  const rows = rowsText(job.rows);
  if (job.status === 'failed') return job.problem ?? 'It did not work. Try again.';
  if (job.kind === 'export') {
    return job.products === null ? rows : `${productsCount(job.products)}, ${rows}`;
  }
  switch (job.status) {
    case 'checked':
      return `${rows} checked, not imported yet`;
    case 'done':
    case 'stopped':
      return job.products === null ? rows : `${productsCount(job.products)} saved`;
    case 'cancelled':
      return 'Nothing was saved';
    default:
      return rows;
  }
}
