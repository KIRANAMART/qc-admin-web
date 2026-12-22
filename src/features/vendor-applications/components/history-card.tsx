import Link from 'next/link';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { eventTitle, rejectText } from '../lib/application';
import { CHANGE_ITEM_LABELS, CHANGE_REASON_LABELS } from '../lib/labels';
import { applicationHref } from '../lib/paths';
import type { VendorApplication, VendorApplicationEvent } from '../types';
import { InfoCard } from './info-card';

/** Every step, newest first, with what was asked and why. */
export function HistoryCard({ application }: { application: VendorApplication }) {
  const previous = application.previous_application;
  return (
    <InfoCard title='History'>
      <ol className='divide-y'>
        {application.history.map((event) => (
          <li key={event.id} className='flex flex-col gap-0.5 py-2 text-sm first:pt-0'>
            <span>
              <span className='font-medium'>{eventTitle(event)}</span>
              {event.by_name && ` by ${event.by_name}`}
            </span>
            <EventDetails event={event} />
            <time dateTime={event.happened_at} className='text-muted-foreground text-xs'>
              {formatDateTime(event.happened_at)}
            </time>
          </li>
        ))}
      </ol>
      {previous && (
        <p className='mt-2 border-t pt-3 text-sm'>
          This business applied before:{' '}
          <Link
            href={applicationHref(previous.id)}
            className='text-primary font-medium hover:underline'
          >
            {previous.number}
          </Link>
        </p>
      )}
    </InfoCard>
  );
}

function EventDetails({ event }: { event: VendorApplicationEvent }) {
  if (event.requested_changes.length > 0) {
    return (
      <ul className='text-muted-foreground flex flex-col gap-0.5'>
        {event.requested_changes.map(({ item, reason, message }) => (
          <li key={item}>
            {CHANGE_ITEM_LABELS[item]}: {CHANGE_REASON_LABELS[reason].toLowerCase()}
            {message && `. "${message}"`}
          </li>
        ))}
      </ul>
    );
  }
  if (!event.reject_reason) return null;
  return (
    <span className='text-muted-foreground'>
      {rejectText(event)}
      {event.note && `. Internal note: "${event.note}"`}
    </span>
  );
}
