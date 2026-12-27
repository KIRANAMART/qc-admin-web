import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { lastChange } from '../lib/format';
import { historyHref } from '../lib/paths';

/** What a saved catalog master is used for, and who changed it last. */
export function UsedByCard({
  title,
  rows,
  record,
  canViewHistory,
  onLeave
}: {
  title: string;
  rows: [label: string, value: ReactNode][];
  record: { id: string; updated_at: string; updated_by: string | null };
  canViewHistory: boolean;
  /** Can stop the link, to keep unsaved changes. */
  onLeave: (e: MouseEvent) => void;
}) {
  return (
    <InfoCard title={title}>
      <div className='flex flex-col gap-3'>
        <InfoList rows={[...rows, ['Last change', lastChange(record)]]} />
        {canViewHistory && (
          <Link
            href={historyHref(record.id)}
            onClick={onLeave}
            className='text-primary text-sm underline underline-offset-4'
          >
            View change history
          </Link>
        )}
      </div>
    </InfoCard>
  );
}
