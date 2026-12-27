'use client';

import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { SortHead } from '@/components/sort-head';
import { SkeletonRows } from '@/features/catalog-masters/shared/components/list-skeletons';
import { formatDay } from '@/features/vendor-applications/lib/dates';
import { brandText, isNewBrand } from '../lib/labels';
import { requestHref } from '../lib/paths';
import type { RequestListItem } from '../types';
import { MatchBadge } from './match-badge';
import { PhotoThumb } from './photo-thumb';
import { RequestAge } from './request-age';
import { RequestStatusBadge } from './request-status-badge';

/** CAT-W3.1 rows from 768 px up. No row menu: every decision is made on the review page. */
export function RequestsTable({
  requests,
  loading,
  direction,
  onSort
}: {
  requests: RequestListItem[];
  loading: boolean;
  direction: 'asc' | 'desc';
  onSort: () => void;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Product requests' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            <TableHead>Product</TableHead>
            <TableHead>Vendor</TableHead>
            <TableHead>Already in catalog?</TableHead>
            <TableHead>Status</TableHead>
            <SortHead by='sent' label='Sent' sort={{ by: 'sent', direction }} onSort={onSort} />
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <SkeletonRows columns={5} rows={6} />
          ) : (
            requests.map((request) => (
              <TableRow key={request.id}>
                <TableCell className='min-w-56 whitespace-normal'>
                  <div className='flex items-center gap-2.5'>
                    <PhotoThumb url={request.photo_url} />
                    <div className='flex min-w-0 flex-col'>
                      <Link
                        href={requestHref(request.number)}
                        className='text-primary font-medium break-words hover:underline'
                      >
                        {request.name}
                      </Link>
                      <span className='text-muted-foreground text-xs'>
                        {brandText(request)}
                        {isNewBrand(request) && ', new brand'} · {request.category.path.at(-1)}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className='flex flex-col'>
                    {request.vendor?.name ?? '-'}
                    <span className='text-muted-foreground text-xs'>{request.vendor?.number}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <MatchBadge match={request.match} />
                </TableCell>
                <TableCell>
                  <RequestStatusBadge request={request} />
                </TableCell>
                <TableCell>
                  <div className='flex flex-col'>
                    {formatDay(request.sent_at)}
                    <RequestAge request={request} />
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
