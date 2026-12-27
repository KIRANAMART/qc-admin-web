'use client';

import type { MouseEvent } from 'react';
import { Skeleton } from '@kiranamart/ui-web';
import { useStoreServiceArea } from '../api/use-store-service-area';
import { useEditBase } from '../hooks/use-edit-base';
import { AREA_TAB } from '../lib/tabs';
import type { StoreAbilities, StoreServiceArea, StoreTab } from '../types';
import { ServiceAreaEditor } from './service-area-editor';
import { ServiceAreaSummary } from './service-area-summary';
import { StoreTabPage } from './store-tab-page';

interface Props {
  id: string;
  abilities: StoreAbilities;
  tabs: StoreTab[];
}

/** STR-W3.1 Service area tab: loads the area and its neighbours. */
export function ServiceAreaView(props: Props) {
  const query = useStoreServiceArea(props.id, true);
  const page = {
    ...props,
    current: AREA_TAB,
    what: 'the service area',
    query,
    store: query.data?.store,
    skeleton: <AreaSkeleton />
  };
  if (!query.data) return <StoreTabPage {...page}>{null}</StoreTabPage>;
  if (!props.abilities.canEditArea) {
    return (
      <StoreTabPage {...page}>
        <ServiceAreaSummary view={query.data} />
      </StoreTabPage>
    );
  }
  return (
    <EditableArea page={page} live={query.data} reload={async () => (await query.refetch()).data} />
  );
}

const versionOf = (view: StoreServiceArea) => view.area?.version ?? null;

function EditableArea({
  page,
  live,
  reload
}: {
  page: Omit<Parameters<typeof StoreTabPage>[0], 'children'>;
  live: StoreServiceArea;
  reload: () => Promise<StoreServiceArea | undefined>;
}) {
  const { base, key, dirty, setDirty, restart } = useEditBase(live, versionOf);
  const onLeave = (event: MouseEvent) => {
    if (dirty && !window.confirm('Discard changes?')) event.preventDefault();
  };
  return (
    <StoreTabPage {...page} onLeave={onLeave}>
      <ServiceAreaEditor
        key={key}
        saved={base.area}
        // Always the newest: another store may have changed its area meanwhile.
        store={live.store}
        neighbours={live.neighbours}
        onDirty={setDirty}
        onSaved={restart}
        onReload={async () => {
          const fresh = await reload();
          if (fresh) restart(fresh);
        }}
        onNeighboursChanged={() => void reload()}
      />
    </StoreTabPage>
  );
}

function AreaSkeleton() {
  return (
    <div
      role='status'
      aria-label='Loading service area'
      className='grid gap-4 md:grid-cols-[minmax(0,1fr)_18rem]'
    >
      <Skeleton className='h-75 md:h-120' />
      <div className='flex flex-col gap-4'>
        {['h-5 w-24', 'h-9', 'h-5 w-32', 'h-9'].map((size, i) => (
          <Skeleton key={i} className={size} />
        ))}
      </div>
    </div>
  );
}
