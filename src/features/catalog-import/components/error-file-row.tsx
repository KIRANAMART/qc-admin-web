'use client';

import { Button } from '@kiranamart/ui-web';
import { useDownload } from '../api/use-download';
import type { ImportJob } from '../types';

/** The rows that were left out, with a column that says why. */
export function ErrorFileRow({ job }: { job: Pick<ImportJob, 'id'> }) {
  const download = useDownload();
  return (
    <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
      <Button
        type='button'
        variant='outline'
        loading={download.isPending}
        onClick={() => download.mutate({ kind: 'errors', id: job.id })}
      >
        Download error file
      </Button>
      <p className='text-muted-foreground text-sm'>
        Only the rows that are left out, with the reason. Correct them there and import that file.
      </p>
    </div>
  );
}
