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
import { statusHint } from '../lib/format';
import { storeHref } from '../lib/paths';
import type { StoreSort } from '../lib/url-state';
import type { StoreAbilities, StoreListItem, SwitchAction } from '../types';
import { StoreStatusBadge, StoreTypeBadge } from './store-badges';
import { StoreRowMenu } from './store-row-menu';

const SKELETON_ROWS = 6;
const COLUMNS = 6;

/** STR-W2.1 rows from 768 px up: store + code, city, type, status + reason, contact, menu. */
export function StoresTable({
  stores,
  loading,
  sort,
  onSort,
  abilities,
  onSwitch
}: {
  stores: StoreListItem[];
  loading: boolean;
  sort: SortState<StoreSort>;
  onSort: (by: StoreSort) => void;
  abilities: StoreAbilities;
  onSwitch: (store: StoreListItem, action: SwitchAction) => void;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Dark stores' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            <SortHead by='name' label='Store' sort={sort} onSort={onSort} />
            <SortHead by='city' label='City' sort={sort} onSort={onSort} />
            <TableHead>Type</TableHead>
            <SortHead by='status' label='Status' sort={sort} onSort={onSort} />
            <TableHead>Contact</TableHead>
            <TableHead>
              <span className='sr-only'>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading
            ? Array.from({ length: SKELETON_ROWS }, (_, row) => (
                <TableRow key={row} data-testid='store-skeleton'>
                  {Array.from({ length: COLUMNS }, (__, cell) => (
                    <TableCell key={cell}>
                      <Skeleton className='h-4 w-full max-w-24' />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : stores.map((store) => (
                <TableRow key={store.id}>
                  <TableCell>
                    <div className='flex flex-col'>
                      <Link
                        href={storeHref(store.id)}
                        className='text-primary font-medium hover:underline'
                      >
                        {store.name}
                      </Link>
                      <span className='text-muted-foreground text-xs'>{store.code}</span>
                    </div>
                  </TableCell>
                  <TableCell>{store.city.name}</TableCell>
                  <TableCell>
                    <StoreTypeBadge type={store.type} />
                  </TableCell>
                  <TableCell>
                    <div className='flex flex-col items-start gap-1'>
                      <StoreStatusBadge status={store.status} />
                      <span className='text-muted-foreground text-xs'>{statusHint(store)}</span>
                    </div>
                  </TableCell>
                  <TableCell className='whitespace-nowrap'>{store.contact_phone}</TableCell>
                  <TableCell className='text-right'>
                    <StoreRowMenu store={store} abilities={abilities} onSwitch={onSwitch} />
                  </TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  );
}
