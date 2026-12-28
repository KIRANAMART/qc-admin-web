import Link from 'next/link';
import {
  Badge,
  buttonVariants,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { formatWhen } from '@/features/audit-log/lib/format';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { cn } from '@/lib/utils';
import { priceFileHref } from '../../shared/lib/paths';
import type { PriceFile } from '../../types';
import { fileResult, fileStatus } from '../lib/file-state';

/** Every file of the team, newest first; the same as cards on a phone. */
export function FilesTable({ files, loading }: { files: PriceFile[]; loading: boolean }) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Table aria-label='Price files' aria-busy={loading || undefined}>
          <TableHeader className='bg-muted'>
            <TableRow>
              <TableHead>File</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Result</TableHead>
              <TableHead>By</TableHead>
              <TableHead>
                <span className='sr-only'>Action</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <SkeletonRows columns={5} rows={4} />
            ) : (
              files.map((file) => (
                <TableRow key={file.id}>
                  <TableCell className='whitespace-normal'>
                    <span className='block font-medium break-all'>{file.file_name}</span>
                    <span className='text-muted-foreground text-xs'>
                      {file.number}, {formatWhen(file.created_at)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <FileBadge file={file} />
                  </TableCell>
                  <TableCell className='whitespace-normal'>{fileResult(file)}</TableCell>
                  <TableCell>{file.created_by_name}</TableCell>
                  <TableCell className='text-right'>
                    <OpenLink file={file} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className='md:hidden'>
        {loading ? (
          <SkeletonCards label='Loading price files' />
        ) : (
          <ul aria-label='Price files' className='flex flex-col gap-2'>
            {files.map((file) => (
              <li key={file.id} className='flex flex-col gap-2 rounded-lg border p-3 text-sm'>
                <span className='font-medium break-all'>{file.file_name}</span>
                <span>
                  <FileBadge file={file} />
                </span>
                <span>{fileResult(file)}</span>
                <span className='text-muted-foreground text-xs'>
                  {file.number}, {formatWhen(file.created_at)}, {file.created_by_name}
                </span>
                <span>
                  <OpenLink file={file} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function FileBadge({ file }: { file: PriceFile }) {
  const { label, tone } = fileStatus(file);
  return <Badge variant={tone}>{label}</Badge>;
}

function OpenLink({ file }: { file: PriceFile }) {
  const word = file.status === 'checked' ? 'Continue' : 'Open';
  return (
    <Link
      href={priceFileHref(file.number)}
      aria-label={`${word} ${file.file_name}`}
      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
    >
      {word}
    </Link>
  );
}
