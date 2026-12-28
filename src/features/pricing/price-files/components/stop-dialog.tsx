'use client';

import { QuestionDialog } from '@/features/catalog-import/components/question-dialog';
import type { PriceFile } from '../../types';
import { useStopPriceFile } from '../api/use-stop-price-file';
import { hasStarted } from '../lib/file-state';

/** Before saving it cancels the file; while saving, what is saved stays. */
export function StopDialog({ file, onClose }: { file: PriceFile; onClose: () => void }) {
  const stop = useStopPriceFile(file);
  const running = hasStarted(file);
  return (
    <QuestionDialog
      open
      title={running ? 'Stop saving?' : 'Cancel this file?'}
      description={
        running
          ? 'Prices that are saved already stay. The others keep their old price, and you can go on later.'
          : 'Nothing is saved yet, and nothing will be.'
      }
      yes={running ? 'Stop' : 'Cancel file'}
      no={running ? 'Keep saving' : 'Go back'}
      destructive
      busy={stop.isPending}
      onNo={onClose}
      onYes={() => stop.mutate(undefined, { onSettled: onClose })}
    />
  );
}
