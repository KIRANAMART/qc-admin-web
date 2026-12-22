'use client';

import Link from 'next/link';
import {
  Button,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { formatWhen, formatWhenFull } from '@/features/audit-log/lib/format';
import { cityHeadLabel } from '../lib/format';
import { cityStoresHref, editCityHref } from '../lib/paths';
import type { CitySort } from '../lib/url-state';
import type { City, CityAbilities } from '../types';
import { CityRowMenu } from './city-row-menu';
import { CityStatusBadge } from './city-status-badge';

const SKELETON_ROWS = 5;

export interface SortState {
  by: CitySort;
  direction: 'asc' | 'desc';
}

/** STR-W1.1 rows from 768 px up: city + state, code, status, stores, city head, updated, menu. */
export function CitiesTable({
  cities,
  loading,
  sort,
  onSort,
  abilities
}: {
  cities: City[];
  loading: boolean;
  sort: SortState;
  onSort: (by: CitySort) => void;
  abilities: CityAbilities;
}) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Cities' aria-busy={loading || undefined}>
        <TableHeader className='bg-muted'>
          <TableRow>
            <SortHead by='name' label='City' sort={sort} onSort={onSort} />
            <TableHead>Code</TableHead>
            <SortHead by='status' label='Status' sort={sort} onSort={onSort} />
            <TableHead>Dark stores</TableHead>
            <TableHead>City head</TableHead>
            <SortHead by='updated_at' label='Updated' sort={sort} onSort={onSort} />
            <TableHead>
              <span className='sr-only'>Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading
            ? Array.from({ length: SKELETON_ROWS }, (_, row) => (
                <TableRow key={row} data-testid='city-skeleton'>
                  {Array.from({ length: 7 }, (__, cell) => (
                    <TableCell key={cell}>
                      <Skeleton className='h-4 w-full max-w-24' />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : cities.map((city) => <CityRow key={city.id} city={city} abilities={abilities} />)}
        </TableBody>
      </Table>
    </div>
  );
}

function CityRow({ city, abilities }: { city: City; abilities: CityAbilities }) {
  const head = cityHeadLabel(city.city_heads);
  return (
    <TableRow>
      <TableCell>
        <div className='flex flex-col'>
          {abilities.canEdit ? (
            <Link href={editCityHref(city.id)} className='text-primary font-medium hover:underline'>
              {city.name}
            </Link>
          ) : (
            <span className='font-medium'>{city.name}</span>
          )}
          <span className='text-muted-foreground text-xs'>{city.state}</span>
        </div>
      </TableCell>
      <TableCell>{city.code}</TableCell>
      <TableCell>
        <CityStatusBadge status={city.status} />
      </TableCell>
      <TableCell>
        <Link
          href={cityStoresHref(city.id)}
          aria-label={`${city.name}: ${city.stores.open} open of ${city.stores.total} dark stores`}
          className='hover:underline'
        >
          <span className='underline underline-offset-4'>{city.stores.open} open</span> /{' '}
          {city.stores.total} total
        </Link>
      </TableCell>
      <TableCell title={city.city_heads.map((person) => person.name).join(', ') || undefined}>
        {head ?? <span className='text-muted-foreground'>Not assigned</span>}
      </TableCell>
      <TableCell title={formatWhenFull(city.updated_at)} className='whitespace-nowrap'>
        {formatWhen(city.updated_at)}
      </TableCell>
      <TableCell className='text-right'>
        <CityRowMenu city={city} abilities={abilities} />
      </TableCell>
    </TableRow>
  );
}

function SortHead({
  by,
  label,
  sort,
  onSort
}: {
  by: CitySort;
  label: string;
  sort: SortState;
  onSort: (by: CitySort) => void;
}) {
  const active = sort.by === by;
  const Icon = !active
    ? Icons.chevronsUpDown
    : sort.direction === 'asc'
      ? Icons.chevronUp
      : Icons.chevronDown;
  return (
    <TableHead
      aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <Button variant='ghost' size='sm' className='-mx-2' onClick={() => onSort(by)}>
        {label}
        <Icon className='size-4' aria-hidden='true' />
      </Button>
    </TableHead>
  );
}
