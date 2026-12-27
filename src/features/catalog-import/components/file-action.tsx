'use client';

import Link from 'next/link';
import { Button, buttonVariants, toast } from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';
import { useCreateExport } from '../api/use-create-export';
import { useDownload } from '../api/use-download';
import { isExpired, isWorking } from '../lib/file-status';
import { importHref } from '../lib/paths';
import { exportProblem } from '../lib/export-problem';
import type { ExportBody, FileJob } from '../types';

/** The one thing to do next with a file: open or go on with an import, download an export. */
export function FileAction({ file, canImport }: { file: FileJob; canImport: boolean }) {
  if (file.kind === 'import') {
    const waits = canImport && file.status === 'checked';
    return (
      <Link
        href={importHref(file.number)}
        aria-label={`${waits ? 'Continue' : 'Open'} ${file.file_name}`}
        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
      >
        {waits ? 'Continue' : 'Open'}
      </Link>
    );
  }
  if (file.status === 'failed') return <TryAgain file={file} />;
  return isWorking(file) || isExpired(file) ? null : <DownloadExport file={file} />;
}

function DownloadExport({ file }: { file: FileJob }) {
  const download = useDownload();
  return (
    <Button
      type='button'
      variant='outline'
      size='sm'
      aria-label={`Download ${file.file_name}`}
      loading={download.isPending}
      onClick={() => download.mutate({ kind: 'export', id: file.id })}
    >
      Download
    </Button>
  );
}

/** The same export once more, with the same choices. */
function TryAgain({ file }: { file: FileJob }) {
  const create = useCreateExport();
  return (
    <Button
      type='button'
      variant='outline'
      size='sm'
      aria-label={`Try ${file.file_name} again`}
      loading={create.isPending}
      onClick={() =>
        create.mutate(file.options as ExportBody, {
          onSuccess: () => toast.success('Export started. It shows up in the list.'),
          onError: (error) => {
            const { message, requestId } = exportProblem(error);
            toast.error(message, { description: requestId && `Request id: ${requestId}` });
          }
        })
      }
    >
      Try again
    </Button>
  );
}
