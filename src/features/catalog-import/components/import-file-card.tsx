'use client';

import { Button } from '@kiranamart/ui-web';
import { formatWhen } from '@/features/audit-log/lib/format';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { useDownload } from '../api/use-download';
import { MODES } from '../lib/modes';
import type { ImportJob } from '../types';

/** Which file this is, who sent it and what it should do. */
export function ImportFileCard({ job }: { job: ImportJob }) {
  const download = useDownload();
  const lines = [
    [job.file_name, countOf(job.rows, 'row')],
    ['What it does', MODES.find(({ value }) => value === job.mode)?.title ?? job.mode],
    ['Sent by', `${job.created_by}, ${formatWhen(job.created_at)}`]
  ] as const;
  return (
    <InfoCard
      title='File'
      action={
        job.has_file ? (
          <Button
            type='button'
            variant='link'
            loading={download.isPending}
            onClick={() => download.mutate({ kind: 'import', id: job.id })}
          >
            Download original
          </Button>
        ) : undefined
      }
    >
      <dl className='flex flex-col gap-2 text-sm'>
        {lines.map(([term, text]) => (
          <div key={term} className='flex flex-col sm:flex-row sm:gap-4'>
            <dt className='text-muted-foreground break-all sm:w-56 sm:shrink-0'>{term}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </InfoCard>
  );
}
