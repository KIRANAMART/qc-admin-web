import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { formatWhen } from '@/features/audit-log/lib/format';
import { SkeletonRows } from '@/features/catalog-masters/shared/components/list-skeletons';
import { fileResult } from '../lib/file-status';
import type { FileJob } from '../types';
import { FileAction } from './file-action';
import { FileStatusBadge } from './file-status-badge';

export const KIND_LABELS = { import: 'Import', export: 'Export' } as const;

/** Imports and exports from 768 px up, newest first. */
export function FilesTable({
  files,
  loading,
  canImport
}: {
  files: FileJob[];
  loading: boolean;
  canImport: boolean;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Files' aria-busy={loading || undefined}>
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
            <SkeletonRows columns={5} rows={5} />
          ) : (
            files.map((file) => (
              <TableRow key={file.id}>
                <TableCell className='whitespace-normal'>
                  <div className='flex flex-col'>
                    <span className='font-medium break-all'>{file.file_name}</span>
                    <span className='text-muted-foreground text-xs'>
                      {KIND_LABELS[file.kind]} {file.number}, {formatWhen(file.created_at)}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <FileStatusBadge file={file} />
                </TableCell>
                <TableCell className='whitespace-normal'>{fileResult(file)}</TableCell>
                <TableCell>{file.created_by}</TableCell>
                <TableCell className='text-right'>
                  <FileAction file={file} canImport={canImport} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
