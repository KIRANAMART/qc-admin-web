import Link from 'next/link';
import { Skeleton } from '@kiranamart/ui-web';
import { formatDay } from '../lib/dates';
import { DELIVERY_LABELS } from '../lib/labels';
import { applicationHref } from '../lib/paths';
import type { VendorApplicationListItem } from '../types';
import { ApplicationStatusBadge } from './application-status-badge';
import { WaitingTime } from './waiting-time';

/** VND-W1.1 below 768 px: one card per application; tapping it opens the review page. */
export function ApplicationCards({
  applications,
  loading
}: {
  applications: VendorApplicationListItem[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <ul className='flex flex-col gap-2' aria-label='Loading applications'>
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className='flex flex-col gap-2 rounded-lg border p-3'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='h-3 w-48' />
            <Skeleton className='h-3 w-40' />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className='flex flex-col gap-2' aria-label='Vendor applications'>
      {applications.map((application) => (
        <li key={application.id} className='rounded-lg border'>
          <Link
            href={applicationHref(application.id)}
            className='hover:bg-muted/50 flex flex-col gap-1 rounded-lg p-3'
          >
            <span className='flex items-center justify-between gap-2'>
              <span className='text-sm font-semibold'>
                {application.shop_name ?? application.number}
              </span>
              <ApplicationStatusBadge application={application} />
            </span>
            <span className='text-muted-foreground text-xs'>
              {[
                application.number,
                application.city.name,
                application.delivery_mode && DELIVERY_LABELS[application.delivery_mode]
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            <span className='text-muted-foreground text-xs'>
              {application.documents.ok} of {application.documents.required} OK
              {application.submitted_at && (
                <>
                  {' · '}
                  {formatDay(application.submitted_at)}, <WaitingTime application={application} />
                </>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
