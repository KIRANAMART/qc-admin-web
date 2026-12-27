import { formatWhen } from '@/features/audit-log/lib/format';
import { SkeletonCards } from '@/features/catalog-masters/shared/components/list-skeletons';
import { fileResult } from '../lib/file-status';
import type { FileJob } from '../types';
import { FileAction } from './file-action';
import { FileStatusBadge } from './file-status-badge';
import { KIND_LABELS } from './files-table';

/** The same list on a phone. */
export function FileCards({
  files,
  loading,
  canImport
}: {
  files: FileJob[];
  loading: boolean;
  canImport: boolean;
}) {
  if (loading) return <SkeletonCards label='Loading files' />;
  return (
    <ul aria-label='Files' className='flex flex-col gap-2'>
      {files.map((file) => (
        <li key={file.id} className='flex flex-col gap-2 rounded-lg border p-3 text-sm'>
          <div className='flex items-start justify-between gap-2'>
            <span className='min-w-0 font-medium break-all'>{file.file_name}</span>
            <FileStatusBadge file={file} />
          </div>
          <span>{fileResult(file)}</span>
          <span className='text-muted-foreground text-xs'>
            {KIND_LABELS[file.kind]} {file.number}, {formatWhen(file.created_at)}, {file.created_by}
          </span>
          <div className='empty:hidden'>
            <FileAction file={file} canImport={canImport} />
          </div>
        </li>
      ))}
    </ul>
  );
}
