import { Button, Spinner } from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';
import type { FileView } from '../hooks/use-file-view';
import type { OpenedFileState } from '../hooks/use-opened-file';
import { FileCanvas } from './file-canvas';

/** The grey box with the page in it, or "opening", or "didn't open". */
export function FileStage({
  opened,
  view,
  label,
  className
}: {
  opened: OpenedFileState;
  view: FileView;
  label: string;
  className?: string;
}) {
  const { file, failed, requestId, retry, onBroken } = opened;
  return (
    <div className={cn('bg-muted relative rounded-lg', className)}>
      {file && !failed && <FileCanvas file={file} view={view} label={label} onBroken={onBroken} />}
      {!file && !failed && (
        <div
          role='status'
          className='text-muted-foreground absolute inset-0 flex items-center justify-center gap-2 text-sm'
        >
          <Spinner aria-hidden='true' role='presentation' />
          Opening file…
        </div>
      )}
      {failed && (
        <div
          role='alert'
          className='absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center'
        >
          <p className='font-semibold'>This file didn&apos;t open</p>
          <p className='text-muted-foreground text-sm'>
            The link may have expired.{requestId && ` Request id ${requestId}.`}
          </p>
          <Button variant='outline' onClick={retry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
