'use client';

import type { MouseEvent } from 'react';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { useStore } from '../api/use-store';
import { useStoreTimings } from '../api/use-store-timings';
import { useEditBase } from '../hooks/use-edit-base';
import { TIMINGS_TAB } from '../lib/tabs';
import { timingsLine } from '../lib/timings-text';
import type { StoreAbilities, StoreTab, StoreTimings } from '../types';
import { ClosuresCard } from './closures-card';
import { OpeningHoursCard } from './opening-hours-card';
import { OpeningHoursForm } from './opening-hours-form';
import { OpeningHoursList } from './opening-hours-list';
import { CardSkeleton, StoreTabPage } from './store-tab-page';

interface Props {
  id: string;
  abilities: StoreAbilities;
  tabs: StoreTab[];
}

/** STR-W3.2 Timings tab: opening hours per weekday, and holiday closures. */
export function StoreTimingsView(props: Props) {
  const query = useStoreTimings(props.id, true);
  const page = {
    ...props,
    current: TIMINGS_TAB,
    what: 'the timings',
    query,
    store: query.data?.store,
    skeleton: (
      <div role='status' aria-label='Loading timings' className={COLUMNS}>
        <CardSkeleton lines={7} />
        <CardSkeleton lines={3} />
      </div>
    )
  };
  if (!query.data) return <StoreTabPage {...page}>{null}</StoreTabPage>;
  return (
    <Timings page={page} live={query.data} reload={async () => (await query.refetch()).data} />
  );
}

const COLUMNS = 'grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]';
const versionOf = (timings: StoreTimings) => timings.hours?.version ?? null;

function Timings({
  page,
  live,
  reload
}: {
  page: Omit<Parameters<typeof StoreTabPage>[0], 'children'>;
  live: StoreTimings;
  reload: () => Promise<StoreTimings | undefined>;
}) {
  const { id, abilities } = page;
  const { base, key, dirty, setDirty, restart } = useEditBase(live, versionOf);
  const details = useStore(id, abilities.canViewStore).data;
  const line = timingsLine(live, details);
  const onLeave = (event: MouseEvent) => {
    if (dirty && !window.confirm('Discard changes?')) event.preventDefault();
  };
  const text = (
    <p>
      <strong>{line.title}</strong> {line.text}
    </p>
  );
  return (
    <StoreTabPage {...page} onLeave={onLeave}>
      {line.tone === 'warning' ? (
        <AuthBanner tone='warning'>{text}</AuthBanner>
      ) : (
        <div className='bg-muted/50 rounded-lg border px-3 py-2.5 text-sm'>{text}</div>
      )}
      <div className={COLUMNS}>
        <OpeningHoursCard>
          {abilities.canEditTimings ? (
            <OpeningHoursForm
              key={key}
              storeId={id}
              hours={base.hours}
              closures={live.closures}
              takingOrders={live.now?.taking_orders ?? false}
              onDirty={setDirty}
              onSaved={restart}
              onReload={async () => {
                const fresh = await reload();
                if (fresh) restart(fresh);
              }}
            />
          ) : (
            <OpeningHoursList hours={live.hours} />
          )}
        </OpeningHoursCard>
        <ClosuresCard storeId={id} timings={live} canEdit={abilities.canEditTimings} />
      </div>
    </StoreTabPage>
  );
}
