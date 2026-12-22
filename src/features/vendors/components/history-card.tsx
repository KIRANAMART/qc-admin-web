import Link from 'next/link';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { eventBy, eventText } from '../lib/format';
import { vendorHistoryHref } from '../lib/paths';
import type { Vendor } from '../types';

/** The last changes by staff and by the vendor, then the approval. The audit log has all of it. */
export function HistoryCard({ vendor, canViewAll }: { vendor: Vendor; canViewAll: boolean }) {
  const lines = [
    ...vendor.history.map((event) => ({
      id: event.id,
      ...eventText(event),
      by: eventBy(event),
      note: event.note,
      at: event.happened_at
    })),
    {
      id: 'approved',
      title: 'Approved',
      details: null,
      by: vendor.approved_by_name ? `by ${vendor.approved_by_name}` : '',
      note: null,
      at: vendor.approved_at
    }
  ];
  return (
    <InfoCard
      title='History'
      action={
        canViewAll && (
          <Link
            href={vendorHistoryHref(vendor.id)}
            className='text-primary text-sm font-medium hover:underline'
          >
            See all
          </Link>
        )
      }
    >
      <ol className='divide-y'>
        {lines.map(({ id, title, details, by, note, at }) => (
          <li key={id} className='flex flex-col gap-0.5 py-2 text-sm first:pt-0'>
            <span>
              <span className='font-medium'>{title}</span> {by}
            </span>
            {details && <span className='text-muted-foreground'>{details}</span>}
            {note && (
              <span className='text-muted-foreground'>Internal note: &quot;{note}&quot;</span>
            )}
            <time dateTime={at} className='text-muted-foreground text-xs'>
              {formatDateTime(at)}
            </time>
          </li>
        ))}
      </ol>
    </InfoCard>
  );
}
