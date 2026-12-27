import Link from 'next/link';
import { SkeletonCards } from '@/features/catalog-masters/shared/components/list-skeletons';
import { formatDay } from '@/features/vendor-applications/lib/dates';
import { brandText } from '../lib/labels';
import { requestHref } from '../lib/paths';
import type { RequestListItem } from '../types';
import { MatchBadge } from './match-badge';
import { PhotoThumb } from './photo-thumb';
import { RequestAge } from './request-age';
import { RequestStatusBadge } from './request-status-badge';

/** The queue on a phone. The whole card opens the request. */
export function RequestCards({
  requests,
  loading
}: {
  requests: RequestListItem[];
  loading: boolean;
}) {
  if (loading) return <SkeletonCards label='Loading product requests' />;
  return (
    <ul aria-label='Product requests' className='flex flex-col gap-2'>
      {requests.map((request) => (
        <li key={request.id} className='relative flex gap-3 rounded-lg border p-3'>
          <PhotoThumb url={request.photo_url} className='size-12' />
          <div className='flex min-w-0 flex-1 flex-col gap-1 text-sm'>
            <Link
              href={requestHref(request.number)}
              className='font-medium break-words after:absolute after:inset-0'
            >
              {request.name}
            </Link>
            <span className='text-muted-foreground text-xs'>
              {brandText(request)} · {request.vendor?.name ?? 'Unknown vendor'}
            </span>
            <span className='flex gap-2 text-xs'>
              {formatDay(request.sent_at)}
              <RequestAge request={request} />
            </span>
            <span>
              {request.status === 'waiting' ? (
                <MatchBadge match={request.match} />
              ) : (
                <RequestStatusBadge request={request} />
              )}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
