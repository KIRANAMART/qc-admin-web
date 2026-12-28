'use client';

import { useQueryStates } from 'nuqs';
import { useRef, useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useLeaveQuestion } from '@/features/catalog-masters/shared/hooks/use-leave-question';
import { CodHistoryPanel } from '../../cod/components/cod-history-panel';
import { CodView } from '../../cod/components/cod-view';
import { LineTabs } from '../../shared/components/line-tabs';
import { feesHref } from '../../shared/lib/paths';
import { useFeePlaces } from '../api/use-fee-places';
import { findPlace } from '../lib/places';
import { feesUrlState, type FeeTab } from '../lib/url-state';
import { ChargesForm } from './charges-form';
import { DeliveryForm } from './delivery-form';
import { FeeHistoryPanel } from './fee-history-panel';
import { FeesSkeleton } from './fees-skeleton';
import { PlacePicker } from './place-picker';

const nothing = () => false;

/** PRC-W2.1, 2.2 and 2.4: delivery fee, small cart and handling, cash on delivery. */
export function FeesPage({ canViewCities }: { canViewCities: boolean }) {
  const [url, setUrl] = useQueryStates(feesUrlState, { history: 'replace' });
  const { tab } = url;
  const places = useFeePlaces();
  const [reloads, setReloads] = useState(0);
  /** From the menu of a city; the button above shows all of them. */
  const [historyCity, setHistoryCity] = useState<string | null>(null);
  const dirtyRef = useRef<() => boolean>(nothing);
  const { leave, question } = useLeaveQuestion({
    isDirty: () => dirtyRef.current(),
    children: 'Your changes are not saved.'
  });

  const go = (next: { tab: FeeTab; place: string | null }) =>
    dirtyRef.current()
      ? leave(feesHref({ ...next, tab: next.tab === 'delivery' ? null : next.tab }))
      : void setUrl({ ...next, edit: null, history: null });
  const closeHistory = () => {
    setHistoryCity(null);
    void setUrl({ history: null });
  };
  const failed = tab !== 'cod' && places.isError && !places.data;

  return (
    <PageContainer
      pageTitle='Fees'
      pageDescription='What a customer pays on top of the items, and where cash is taken.'
      pageHeaderAction={
        failed ? undefined : (
          <Button variant='outline' onClick={() => void setUrl({ history: true })}>
            Change history
          </Button>
        )
      }
    >
      <LineTabs
        label='Fees'
        tabs={[
          { value: 'delivery', label: 'Delivery fee' },
          { value: 'charges', label: 'Small cart and handling' },
          { value: 'cod', label: 'Cash on delivery' }
        ]}
        value={tab}
        onChange={(next) => go({ tab: next, place: url.place })}
      >
        {tab === 'cod' ? (
          <CodView
            selected={url.edit}
            canViewCities={canViewCities}
            onSelect={(edit) => void setUrl({ edit })}
            onHistory={(cityId) => {
              setHistoryCity(cityId);
              void setUrl({ history: true });
            }}
          />
        ) : (
          feeTab(tab)
        )}
      </LineTabs>
      {tab === 'cod' ? (
        <CodHistoryPanel open={url.history} cityId={historyCity} onClose={closeHistory} />
      ) : (
        <FeeHistoryPanel
          open={url.history}
          kind={tab}
          places={places.data ?? []}
          onClose={closeHistory}
        />
      )}
      {question}
    </PageContainer>
  );

  function feeTab(kind: Exclude<FeeTab, 'cod'>) {
    if (failed) {
      return (
        <LoadError what='the fees' error={places.error} onRetry={() => void places.refetch()} />
      );
    }
    if (!places.data) return <FeesSkeleton />;
    const open = (place: string | null) => go({ tab: kind, place });
    const place = findPlace(places.data, url.place);
    if (!place) {
      return (
        <EmptyPanel
          title='Place not found'
          text='The link may be wrong, or the place belongs to another city.'
        >
          <Button variant='outline' onClick={() => open(null)}>
            Open the fees of all cities
          </Button>
        </EmptyPanel>
      );
    }
    const Form = kind === 'delivery' ? DeliveryForm : ChargesForm;
    return (
      <>
        <PlacePicker places={places.data} place={place} kind={kind} onPick={open} />
        <Form
          key={`${kind} ${place.scope_id} ${reloads}`}
          places={places.data}
          place={place}
          dirtyRef={dirtyRef}
          onOpen={open}
          onReload={async () => {
            const { data, isError } = await places.refetch();
            return isError ? null : (findPlace(data ?? [], url.place) ?? null);
          }}
          onRemoved={async () => {
            await places.refetch();
            setReloads((n) => n + 1);
          }}
        />
      </>
    );
  }
}
