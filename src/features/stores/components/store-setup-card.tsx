'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { formatPoint } from '@/features/maps/lib/coordinates';
import { useStoreServiceArea } from '../api/use-store-service-area';
import { useStoreTimings } from '../api/use-store-timings';
import { hoursSummary } from '../lib/opening-text';
import { storeTabHref } from '../lib/paths';
import { AREA_TAB, TIMINGS_TAB } from '../lib/tabs';
import type { Store, StoreAbilities, StoreServiceArea, StoreTab } from '../types';

/** The three things a store needs before it can open. */
export function StoreSetupCard({
  store,
  abilities,
  tabs
}: {
  store: Store;
  abilities: StoreAbilities;
  tabs: StoreTab[];
}) {
  const { service_area: hasArea, timings: hasTimings } = store.setup;
  const area = useStoreServiceArea(store.id, abilities.canViewArea && hasArea);
  const timings = useStoreTimings(store.id, abilities.canViewTimings && hasTimings);
  const hrefOf = (code: string) => {
    const tab = tabs.find((t) => t.code === code);
    return tab && storeTabHref(tab.path, store.id);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ready to open</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className='flex flex-col gap-3'>
          <Step
            done={hasArea}
            title='Service area'
            text={hasArea ? areaText(area.data) : 'Not drawn yet'}
            href={hrefOf(AREA_TAB)}
          />
          <Step
            done={hasTimings}
            title='Timings'
            text={
              hasTimings
                ? timings.data
                  ? hoursSummary(timings.data.hours)
                  : 'Saved'
                : 'No timings yet'
            }
            href={hrefOf(TIMINGS_TAB)}
          />
          <Step done title='Map pin' text={formatPoint(store)} />
        </ul>
      </CardContent>
    </Card>
  );
}

function areaText(data: StoreServiceArea | undefined): string {
  const area = data?.area;
  if (!area) return 'Saved';
  const size =
    area.radius_km === null
      ? `Own shape, ${area.area_km2.toFixed(1)} km²`
      : `${area.radius_km} km around the store`;
  return area.store_moved ? `${size}. The store moved since, check it` : size;
}

function Step({
  done,
  title,
  text,
  href
}: {
  done: boolean;
  title: string;
  text: string;
  /** Left out when there is no page for it, or no right to open it. */
  href?: string;
}) {
  const Icon = done ? Icons.circleCheck : Icons.warning;
  return (
    <li className='flex items-center gap-3 text-sm'>
      <Icon
        role='img'
        aria-label={done ? 'Done' : 'Missing'}
        className={done ? 'text-success size-5 shrink-0' : 'text-warning size-5 shrink-0'}
      />
      <div className='min-w-0 flex-1'>
        <p className='font-medium'>{title}</p>
        <p className='text-muted-foreground'>{text}</p>
      </div>
      {href && (
        <Link
          href={href}
          aria-label={`${done ? 'View' : 'Add'} ${title.toLowerCase()}`}
          className='text-primary font-medium hover:underline'
        >
          {done ? 'View' : 'Add'}
        </Link>
      )}
    </li>
  );
}
