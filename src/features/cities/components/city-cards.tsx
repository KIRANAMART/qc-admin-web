import Link from 'next/link';
import { Skeleton } from '@kiranamart/ui-web';
import { cityHeadLabel } from '../lib/format';
import { editCityHref } from '../lib/paths';
import type { City } from '../types';
import { CityStatusBadge } from './city-status-badge';

/** STR-W1.1 below 768 px: one card per city; tapping it opens the edit form. */
export function CityCards({
  cities,
  loading,
  canEdit
}: {
  cities: City[];
  loading: boolean;
  canEdit: boolean;
}) {
  if (loading) {
    return (
      <ul className='flex flex-col gap-2' aria-label='Loading cities'>
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className='flex flex-col gap-2 rounded-lg border p-3'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='h-3 w-48' />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className='flex flex-col gap-2' aria-label='Cities'>
      {cities.map((city) => (
        <li key={city.id} className='rounded-lg border'>
          {canEdit ? (
            <Link href={editCityHref(city.id)} className='hover:bg-muted/50 block rounded-lg p-3'>
              <CardBody city={city} />
            </Link>
          ) : (
            <div className='p-3'>
              <CardBody city={city} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function CardBody({ city }: { city: City }) {
  return (
    <span className='flex flex-col gap-1'>
      <span className='flex items-center justify-between gap-2'>
        <span className='text-sm font-semibold'>{city.name}</span>
        <CityStatusBadge status={city.status} />
      </span>
      <span className='text-muted-foreground text-xs'>
        {city.state} · {city.code}
      </span>
      <span className='text-muted-foreground text-xs'>
        Stores {city.stores.open} open / {city.stores.total} total ·{' '}
        {cityHeadLabel(city.city_heads) ?? 'No city head'}
      </span>
    </span>
  );
}
