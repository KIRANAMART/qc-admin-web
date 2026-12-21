'use client';

import {
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';
import { actorLabel, formatWhen, formatWhenFull, moduleLabel, recordLabel } from '../lib/format';
import type { AuditEntry } from '../types';
import { AuditActionBadge } from './audit-action-badge';

const SKELETON_ROWS = 8;

/**
 * IAM-W4.1 rows: When (IST), Actor, Module, Action, Record (opens the drawer), IP.
 * Below 768 px the same entries are cards (action + module, record, actor and time).
 */
export function AuditLogTable({
  entries,
  loading,
  dimmed,
  onOpen
}: {
  entries: AuditEntry[];
  loading: boolean;
  dimmed: boolean;
  onOpen: (id: string) => void;
}) {
  return (
    <div className={cn('transition-opacity', dimmed && 'opacity-60')} aria-busy={loading || dimmed}>
      <div className='hidden md:block'>
        <Table aria-label='Audit log'>
          <TableHeader>
            <TableRow>
              <TableHead className='w-[15%]'>When (IST)</TableHead>
              <TableHead className='w-[20%]'>Actor</TableHead>
              <TableHead className='w-[12%]'>Module</TableHead>
              <TableHead className='w-[14%]'>Action</TableHead>
              <TableHead>Record</TableHead>
              <TableHead className='w-[12%]'>IP</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading
              ? Array.from({ length: SKELETON_ROWS }, (_, i) => (
                  <TableRow key={i} data-testid='audit-skeleton'>
                    {[24, 32, 16, 20, 40, 20].map((w, j) => (
                      <TableCell key={j}>
                        <Skeleton className='h-3' style={{ width: `${w * 4}px` }} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : entries.map((entry) => {
                  const actor = actorLabel(entry);
                  return (
                    <TableRow key={entry.id}>
                      <TableCell
                        title={formatWhenFull(entry.created_at)}
                        className='whitespace-nowrap'
                      >
                        {formatWhen(entry.created_at)}
                      </TableCell>
                      <TableCell>
                        <div className='flex flex-col'>
                          <span className='font-medium'>{actor.name}</span>
                          <span className='text-muted-foreground text-xs'>{actor.sub}</span>
                        </div>
                      </TableCell>
                      <TableCell>{moduleLabel(entry.module)}</TableCell>
                      <TableCell>
                        <AuditActionBadge action={entry.action} />
                      </TableCell>
                      <TableCell>
                        <button
                          type='button'
                          className='text-primary text-left font-medium underline-offset-4 hover:underline'
                          onClick={() => onOpen(entry.id)}
                        >
                          {recordLabel(entry)}
                        </button>
                      </TableCell>
                      <TableCell className='font-mono text-xs'>{entry.ip_address ?? '-'}</TableCell>
                    </TableRow>
                  );
                })}
          </TableBody>
        </Table>
      </div>

      <ul className='flex flex-col gap-2 md:hidden' aria-label='Audit log entries'>
        {loading
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i} className='rounded-lg border p-3'>
                <Skeleton className='mb-2 h-4 w-20' />
                <Skeleton className='mb-2 h-3 w-48' />
                <Skeleton className='h-3 w-32' />
              </li>
            ))
          : entries.map((entry) => (
              <li key={entry.id}>
                <button
                  type='button'
                  onClick={() => onOpen(entry.id)}
                  className='hover:bg-muted/50 flex w-full flex-col gap-1 rounded-lg border p-3 text-left'
                >
                  <span className='flex items-center justify-between gap-2'>
                    <AuditActionBadge action={entry.action} />
                    <span className='text-muted-foreground text-xs'>
                      {moduleLabel(entry.module)}
                    </span>
                  </span>
                  <span className='text-sm font-medium'>{recordLabel(entry)}</span>
                  <span className='text-muted-foreground text-xs'>
                    {actorLabel(entry).name} · {formatWhen(entry.created_at)}
                  </span>
                </button>
              </li>
            ))}
      </ul>
    </div>
  );
}
