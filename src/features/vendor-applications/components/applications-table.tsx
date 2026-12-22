'use client';

import Link from 'next/link';
import {
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { SortHead } from '@/components/sort-head';
import { formatDay } from '../lib/dates';
import { DELIVERY_LABELS } from '../lib/labels';
import { applicationHref } from '../lib/paths';
import type { VendorApplicationListItem } from '../types';
import { ApplicationStatusBadge } from './application-status-badge';
import { WaitingTime } from './waiting-time';

const SKELETON_ROWS = 5;
const COLUMNS = 6;

/** VND-W1.1 rows from 768 px up. No row menu: every decision is made on the review page. */
export function ApplicationsTable({
  applications,
  loading,
  direction,
  onSort
}: {
  applications: VendorApplicationListItem[];
  loading: boolean;
  direction: 'asc' | 'desc';
  onSort: () => void;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Vendor applications' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            <TableHead>Business</TableHead>
            <TableHead>City</TableHead>
            <TableHead>Delivery by</TableHead>
            <TableHead>Documents</TableHead>
            <TableHead>Status</TableHead>
            <SortHead
              by='submitted'
              label='Submitted'
              sort={{ by: 'submitted', direction }}
              onSort={onSort}
            />
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading
            ? Array.from({ length: SKELETON_ROWS }, (_, row) => (
                <TableRow key={row} data-testid='application-skeleton'>
                  {Array.from({ length: COLUMNS }, (__, cell) => (
                    <TableCell key={cell}>
                      <Skeleton className='h-4 w-full max-w-24' />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : applications.map((application) => (
                <TableRow key={application.id}>
                  <TableCell>
                    <div className='flex flex-col'>
                      <Link
                        href={applicationHref(application.id)}
                        className='text-primary font-medium hover:underline'
                      >
                        {application.shop_name ?? application.number}
                      </Link>
                      <span className='text-muted-foreground text-xs'>{application.number}</span>
                    </div>
                  </TableCell>
                  <TableCell>{application.city.name ?? '-'}</TableCell>
                  <TableCell>
                    {application.delivery_mode ? DELIVERY_LABELS[application.delivery_mode] : '-'}
                  </TableCell>
                  <TableCell className='whitespace-nowrap'>
                    {application.documents.ok} of {application.documents.required} OK
                  </TableCell>
                  <TableCell>
                    <ApplicationStatusBadge application={application} />
                  </TableCell>
                  <TableCell>
                    <div className='flex flex-col'>
                      {application.submitted_at ? formatDay(application.submitted_at) : '-'}
                      <WaitingTime application={application} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  );
}
