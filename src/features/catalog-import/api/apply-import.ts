import type { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error';
import type { ImportJob } from '../types';
import { fileKeys } from './keys';

/** Every step answers with the whole import: show it at once and refresh the list and the details. */
export function applyImport(queryClient: QueryClient, job: ImportJob) {
  for (const id of [job.id, job.number]) queryClient.setQueryData(fileKeys.import(id), job);
  void queryClient.invalidateQueries({ queryKey: fileKeys.lists });
  void queryClient.invalidateQueries({ queryKey: fileKeys.importProducts(job.id) });
}

/** A colleague was faster, or the job went on by itself: show where it stands now. */
export function reloadAfterConflict(
  queryClient: QueryClient,
  job: Pick<ImportJob, 'id' | 'number'>,
  error: unknown
) {
  if (!(error instanceof ApiError) || error.status !== 409) return;
  for (const id of [job.id, job.number]) {
    void queryClient.invalidateQueries({ queryKey: fileKeys.import(id) });
  }
}
