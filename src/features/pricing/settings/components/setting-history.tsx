'use client';

import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Button } from '@kiranamart/ui-web';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { CursorButtons } from '../../history/components/cursor-buttons';
import { formatMoment } from '../lib/text';

/** What every line of a setting history has. */
interface Change {
  id: string;
  changed_at: string;
  changed_by_name: string | null;
  note: string | null;
}

export interface HistoryPageOf<Line extends Change> {
  data: Line[];
  meta: { next_cursor: string | null; prev_cursor: string | null };
}

/** The inside of a "Change history" panel: who, when, old and new value. */
export function SettingHistory<Line extends Change>({
  history,
  filter,
  titleOf,
  whereOf,
  detailsOf,
  onMove,
  onClose
}: {
  history: UseQueryResult<HistoryPageOf<Line>>;
  /** One place or vendor only. */
  filter: ReactNode;
  titleOf: (line: Line) => string;
  /** "in Bengaluru", "for all cities"; null when the title says it. */
  whereOf: (line: Line) => string | null;
  /** The values, one line each. */
  detailsOf?: (line: Line) => string[];
  onMove: (cursor: string) => void;
  onClose: () => void;
}) {
  const { data } = history;
  return (
    <div className='flex flex-1 flex-col gap-5'>
      {filter}
      {history.isError && !data ? (
        <LoadError
          what='the change history'
          error={history.error}
          onRetry={() => void history.refetch()}
        />
      ) : !data ? (
        <FormSkeleton label='Loading changes' fields={4} />
      ) : data.data.length === 0 ? (
        <p className='text-sm'>No changes yet.</p>
      ) : (
        <div
          className={cn(
            'flex flex-col gap-3 transition-opacity',
            history.isPlaceholderData && 'opacity-60'
          )}
        >
          <ol aria-label='Changes' className='flex flex-col divide-y'>
            {data.data.map((line) => (
              <li key={line.id} className='flex flex-col gap-1 py-3 text-sm first:pt-0'>
                <strong className='break-words'>{titleOf(line)}</strong>
                {detailsOf?.(line).map((text) => (
                  <span key={text}>{text}</span>
                ))}
                <span className='text-muted-foreground'>
                  {[whereOf(line), `by ${line.changed_by_name ?? 'the system'}`]
                    .filter(Boolean)
                    .join(', ')}
                </span>
                {line.note && <span className='break-words'>“{line.note}”</span>}
                <span className='text-muted-foreground text-xs'>
                  {formatMoment(line.changed_at)}
                </span>
              </li>
            ))}
          </ol>
          <CursorButtons meta={data.meta} onMove={onMove} />
        </div>
      )}
      <p className='text-muted-foreground text-sm'>Lines can’t be changed or deleted.</p>
      <div className='bg-popover sticky bottom-0 mt-auto border-t py-4'>
        <Button type='button' variant='outline' onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}
