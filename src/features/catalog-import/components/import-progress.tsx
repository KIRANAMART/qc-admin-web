import { Progress } from '@/components/ui/progress';
import { toImport } from '../lib/import-state';
import type { ImportJob } from '../types';

const number = new Intl.NumberFormat('en-IN');

/** While the backend works on it. The page asks again by itself. */
export function ImportProgress({ job }: { job: ImportJob }) {
  const { counts, status } = job;
  if (job.waiting_in_queue) {
    return (
      <Box title='Waiting for its turn'>
        Files are worked on one after another.{' '}
        {status === 'running' ? 'The import' : 'The check of this file'} starts by itself. You can
        leave this page.
      </Box>
    );
  }
  const [title, done, total] =
    status === 'running'
      ? ['Importing', counts.saved, toImport(counts)]
      : ['Checking', counts.checked, counts.products];
  return (
    <Box
      // The products are counted once the file was read.
      title={
        total === 0
          ? 'Reading the file…'
          : `${title} ${number.format(done)} of ${number.format(total)} products`
      }
      percent={total === 0 ? 0 : Math.round((done / total) * 100)}
    >
      {status === 'running'
        ? 'You can leave this page, the import goes on. You get an email when it is done.'
        : 'Nothing is saved yet. You can leave this page and come back from the list of files.'}
    </Box>
  );
}

function Box({
  title,
  percent,
  children
}: {
  title: string;
  percent?: number;
  children: React.ReactNode;
}) {
  return (
    <div role='status' className='flex flex-col gap-3 rounded-lg border p-4'>
      <strong>{title}</strong>
      {percent !== undefined && <Progress value={percent} aria-label={title} />}
      <p className='text-muted-foreground text-sm'>{children}</p>
    </div>
  );
}
