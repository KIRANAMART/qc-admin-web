import { Button } from '@kiranamart/ui-web';
import { Progress } from '@/components/ui/progress';
import { fileSize, type CsvFile } from '../lib/csv-file';
import { countOf } from '@/features/catalog-masters/shared/lib/format';

/** The CSV that was picked, and how far it is on its way. */
export function ChosenFile({
  chosen,
  progress,
  onCancel,
  onRemove
}: {
  chosen: CsvFile;
  /** 0 to 1; null while nothing is sent. */
  progress: number | null;
  onCancel: () => void;
  onRemove: () => void;
}) {
  const sending = progress !== null;
  const percent = Math.round((progress ?? 0) * 100);
  return (
    <div className='flex flex-col gap-3 rounded-lg border p-4'>
      <div className='flex items-center justify-between gap-3'>
        <span className='flex min-w-0 flex-col'>
          <strong className='break-all'>{chosen.file.name}</strong>
          <span className='text-muted-foreground text-sm'>
            {countOf(chosen.rows, 'row')}, {fileSize(chosen.file.size)}
          </span>
        </span>
        <Button type='button' variant='outline' onClick={sending ? onCancel : onRemove}>
          {sending ? 'Cancel upload' : 'Remove'}
        </Button>
      </div>
      {sending && (
        <div role='status' className='flex flex-col gap-1.5 text-sm'>
          <Progress value={percent} aria-label='Uploading' />
          {percent < 100 ? `Uploading, ${percent}%` : 'Reading the file…'}
        </div>
      )}
    </div>
  );
}
