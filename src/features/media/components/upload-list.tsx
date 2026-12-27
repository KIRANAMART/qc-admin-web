'use client';

import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { Progress } from '@/components/ui/progress';
import type { Upload, Uploads } from '../hooks/use-uploads';

const isWrong = ({ state }: Upload) => state === 'refused' || state === 'failed';

/** "1 of 3 uploaded, 2 not possible". */
function summary(uploads: Upload[]): string {
  const wrong = uploads.filter(isWrong).length;
  const possible = uploads.length - wrong;
  const done = uploads.filter(({ state }) => state === 'done').length;
  return [
    ...(possible > 0 ? [`${done} of ${possible} uploaded`] : []),
    ...(wrong > 0 ? [`${wrong} not possible`] : [])
  ].join(', ');
}

/** The files on their way: progress, what went wrong, and what can be done about it. */
export function UploadList({
  uploads: { uploads, busy, retry, remove, cancelRest, clear }
}: {
  uploads: Uploads;
}) {
  if (uploads.length === 0) return null;
  return (
    <section aria-label='Uploads' className='flex flex-col gap-2 rounded-lg border p-3'>
      <div className='flex items-center justify-between gap-3'>
        <strong className='text-sm' role='status'>
          {summary(uploads)}
        </strong>
        <Button type='button' variant='outline' size='sm' onClick={busy ? cancelRest : clear}>
          {busy ? 'Cancel rest' : 'Close'}
        </Button>
      </div>
      <ul className='flex max-h-60 flex-col gap-2 overflow-y-auto'>
        {uploads.map((upload) => (
          <li key={upload.key} className='flex flex-col gap-1 text-sm'>
            <div className='flex items-center justify-between gap-3'>
              <span className='min-w-0 truncate'>{upload.file.name}</span>
              <Status upload={upload} />
              {upload.state === 'failed' && (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  aria-label={`Try ${upload.file.name} again`}
                  onClick={() => retry(upload.key)}
                >
                  Try again
                </Button>
              )}
              {isWrong(upload) && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon-sm'
                  aria-label={`Take ${upload.file.name} off this list`}
                  onClick={() => remove(upload.key)}
                >
                  <Icons.close className='size-4' aria-hidden='true' />
                </Button>
              )}
            </div>
            {isWrong(upload) && <span className='text-destructive text-xs'>{upload.message}</span>}
            {upload.state === 'sending' && (
              <Progress
                aria-label={`Uploading ${upload.file.name}`}
                value={Math.round(upload.progress * 100)}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Status({ upload: { state, progress, sent } }: { upload: Upload }) {
  const text = {
    waiting: 'Waiting',
    // All of it has left the browser; our server still passes it on.
    sending: progress < 1 ? `${Math.round(progress * 100)}%` : 'Saving…',
    done: sent?.known ? 'Already in the library' : 'Done',
    refused: '',
    failed: ''
  }[state];
  return text && <span className='text-muted-foreground ml-auto shrink-0 text-xs'>{text}</span>;
}
