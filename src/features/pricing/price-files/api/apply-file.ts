import type { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error';
import { priceKeys } from '../../shared/api/keys';
import type { PriceFile } from '../../types';

/** Every step answers with the whole file: show it at once and refresh the list. */
export function applyFile(queryClient: QueryClient, file: PriceFile) {
  for (const id of [file.id, file.number]) queryClient.setQueryData(priceKeys.file(id), file);
  void queryClient.invalidateQueries({ queryKey: priceKeys.fileLists });
}

/** A colleague was faster, or the worker went on: show where it stands now. */
export function reloadAfterConflict(
  queryClient: QueryClient,
  file: Pick<PriceFile, 'id' | 'number'>,
  error: unknown
) {
  if (!(error instanceof ApiError) || error.status !== 409) return;
  for (const id of [file.id, file.number]) {
    void queryClient.invalidateQueries({ queryKey: priceKeys.file(id) });
  }
}
