import { useQueryClient } from '@tanstack/react-query';
import { applyImport } from '../api/apply-import';
import { sendImport } from '../api/send-import';
import type { ImportJob, ImportMode } from '../types';
import { useFileUpload } from './use-file-upload';

/** The CSV of an import on its way. */
export function useImportUpload({ onSent }: { onSent: (job: ImportJob) => void }) {
  const queryClient = useQueryClient();
  const { run, ...upload } = useFileUpload<ImportJob>({
    onSent: (job) => {
      applyImport(queryClient, job);
      onSent(job);
    }
  });
  return {
    ...upload,
    send: (file: File, mode: ImportMode) => run((options) => sendImport(file, mode, options))
  };
}
