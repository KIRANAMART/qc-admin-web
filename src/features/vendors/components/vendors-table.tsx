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
import { SortHead, type SortState } from '@/components/sort-head';
import { formatDate } from '@/features/vendor-applications/lib/dates';
import { DELIVERY_LABELS } from '@/features/vendor-applications/lib/labels';
import { attentionText } from '../lib/format';
import { vendorHref, vendorTabHref } from '../lib/paths';
import type { VendorSort } from '../lib/url-state';
import type { VendorAbilities, VendorListItem, VendorSwitch } from '../types';
import { VendorRowMenu } from './vendor-row-menu';
import { VendorStatusBadge } from './vendor-status-badge';

const SKELETON_ROWS = 6;
/** Only on wide screens: it is there to sort by. */
const JOINED = 'hidden xl:table-cell';

/** VND-W2.1 rows from 768 px up. */
export function VendorsTable({
  vendors,
  loading,
  sort,
  onSort,
  abilities,
  onSwitch
}: {
  vendors: VendorListItem[];
  loading: boolean;
  sort: SortState<VendorSort>;
  onSort: (by: VendorSort) => void;
  abilities: VendorAbilities;
  onSwitch: (vendor: VendorListItem, action: VendorSwitch) => void;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Vendors' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            <SortHead by='name' label='Vendor' sort={sort} onSort={onSort} />
            <TableHead>City</TableHead>
            <TableHead>Delivery by</TableHead>
            <SortHead by='locations' label='Locations' sort={sort} onSort={onSort} />
            <TableHead>Status</TableHead>
            <SortHead by='joined' label='Joined' sort={sort} onSort={onSort} className={JOINED} />
            <TableHead>
              <span className='sr-only'>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading
            ? Array.from({ length: SKELETON_ROWS }, (_, row) => (
                <TableRow key={row} data-testid='vendor-skeleton'>
                  {Array.from({ length: 6 }, (__, cell) => (
                    <TableCell key={cell}>
                      <Skeleton className='h-4 w-full max-w-24' />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : vendors.map((vendor) => (
                <TableRow key={vendor.id}>
                  <TableCell>
                    <div className='flex flex-col'>
                      <Link
                        href={vendorHref(vendor.id)}
                        className='text-primary font-medium hover:underline'
                      >
                        {vendor.shop_name}
                      </Link>
                      <span className='text-muted-foreground text-xs'>{vendor.number}</span>
                    </div>
                  </TableCell>
                  <TableCell>{vendor.city.name}</TableCell>
                  <TableCell>{DELIVERY_LABELS[vendor.delivery_mode]}</TableCell>
                  <TableCell className='tabular-nums'>
                    {vendor.locations.total > 0 && abilities.canViewLocations ? (
                      <Link
                        href={vendorTabHref(vendor.id, 'locations')}
                        aria-label={`Locations of ${vendor.shop_name}: ${vendor.locations.total}`}
                        className='text-primary font-medium hover:underline'
                      >
                        {vendor.locations.total}
                      </Link>
                    ) : (
                      vendor.locations.total
                    )}
                  </TableCell>
                  <TableCell>
                    <div className='flex flex-col items-start gap-1'>
                      <VendorStatusBadge status={vendor.status} />
                      <span className='text-muted-foreground text-xs whitespace-normal empty:hidden'>
                        {attentionText(vendor)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className={JOINED}>{formatDate(vendor.joined_at)}</TableCell>
                  <TableCell className='text-right'>
                    <VendorRowMenu vendor={vendor} abilities={abilities} onSwitch={onSwitch} />
                  </TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  );
}
