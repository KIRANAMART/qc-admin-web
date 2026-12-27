'use client';

import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { Progress } from '@/components/ui/progress';
import type { Upload } from '@/features/media/hooks/use-uploads';
import { cn } from '@/lib/utils';

/** A file on its way to the product, or one that did not make it. */
export function UploadTile({
  upload: { file, state, progress, message },
  onRetry,
  onRemove
}: {
  upload: Upload;
  onRetry: () => void;
  onRemove: () => void;
}) {
  const wrong = state === 'refused' || state === 'failed';
  return (
    <li className='flex min-w-0 flex-col gap-1.5'>
      <div
        className={cn(
          'bg-muted flex aspect-square flex-col items-center justify-center gap-2 overflow-hidden rounded-lg p-2 text-center text-xs',
          wrong && 'border-destructive text-destructive border'
        )}
      >
        {wrong ? (
          <>
            <span role='alert'>{message}</span>
            {state === 'failed' && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                aria-label={`Try ${file.name} again`}
                onClick={onRetry}
              >
                Try again
              </Button>
            )}
          </>
        ) : (
          <>
            <Progress aria-label={`Uploading ${file.name}`} value={Math.round(progress * 100)} />
            <span className='text-muted-foreground'>
              {state === 'waiting'
                ? 'Waiting'
                : progress < 1
                  ? `${Math.round(progress * 100)}%`
                  : 'Saving…'}
            </span>
          </>
        )}
      </div>
      <div className='flex items-center justify-between gap-1'>
        <span className='text-muted-foreground min-w-0 truncate text-xs' title={file.name}>
          {file.name}
        </span>
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          aria-label={`${wrong ? 'Remove' : 'Stop'} ${file.name}`}
          onClick={onRemove}
        >
          <Icons.close className='size-4' aria-hidden='true' />
        </Button>
      </div>
    </li>
  );
}
