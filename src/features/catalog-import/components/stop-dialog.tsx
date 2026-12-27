'use client';

import { useStopImport } from '../api/use-stop-import';
import { hasStarted } from '../lib/import-state';
import type { ImportJob } from '../types';
import { QuestionDialog } from './question-dialog';

/** Before the import it cancels the file; during the import what is saved stays. */
export function StopDialog({
  open,
  job,
  onClose
}: {
  open: boolean;
  job: ImportJob;
  onClose: () => void;
}) {
  const stop = useStopImport(job);
  // Not the status: that is "stopped" already while the dialog fades out.
  const running = hasStarted(job);
  return (
    <QuestionDialog
      open={open}
      title={running ? 'Stop the import?' : 'Cancel this import?'}
      description={
        running
          ? 'Products that are saved already stay. You can go on with the others later.'
          : 'Nothing is saved yet, and nothing will be.'
      }
      yes={running ? 'Stop import' : 'Cancel import'}
      no={running ? 'Keep importing' : 'Go back'}
      destructive
      busy={stop.isPending}
      onNo={onClose}
      onYes={() => stop.mutate(undefined, { onSettled: onClose })}
    />
  );
}
