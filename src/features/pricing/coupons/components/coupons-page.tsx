'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { whereOptions } from '../../rules/components/where-field';
import { shortListOf } from '../../settings/lib/text';
import { usePriceStores } from '../../shared/api/use-price-stores';
import { LineTabs } from '../../shared/components/line-tabs';
import { COUPON_REPORT_PATH, newCouponHref } from '../../shared/lib/paths';
import type { Coupon, CouponAbilities, CouponTab } from '../../types';
import { useCouponList } from '../api/use-coupon-list';
import { ownPlaces } from '../lib/own-places';
import { couponsUrlState } from '../lib/url-state';
import {
  ActionProblemBanner,
  type ActionProblem,
  type CouponAction
} from './action-problem-banner';
import { CouponHistoryPanel } from './coupon-history-panel';
import { CouponRowMenu } from './coupon-row-menu';
import { CouponsTable } from './coupons-table';
import { DeleteCouponDialog } from './delete-coupon-dialog';
import { SwitchOffDialog } from './switch-off-dialog';
import { SwitchOnDialog } from './switch-on-dialog';

const TABS: { value: CouponTab; label: string }[] = [
  { value: 'live', label: 'Live' },
  { value: 'starts_later', label: 'Starts later' },
  { value: 'finished', label: 'Finished' },
  { value: 'all', label: 'All' }
];

const DIALOGS = {
  switch_off: SwitchOffDialog,
  switch_on: SwitchOnDialog,
  delete: DeleteCouponDialog
};

/** PRC-W3.1 (M07.4): every coupon, what it gives and how often it was used. */
export function CouponsPage({ abilities }: { abilities: CouponAbilities }) {
  const [url, setUrl] = useQueryStates(couponsUrlState, { history: 'replace' });
  const list = useCouponList({
    tab: url.status,
    search: url.q,
    where: url.where,
    page: url.page,
    perPage: DEFAULT_PAGE_SIZE
  });
  const stores = usePriceStores(abilities.canViewStores).data ?? [];
  const [asked, setAsked] = useState<{ action: CouponAction; coupon: Coupon } | null>(null);
  const [problem, setProblem] = useState<ActionProblem | null>(null);

  const coupons = list.data?.data ?? [];
  const counts = list.data?.meta.status_counts;
  const total = list.data?.meta.total ?? 0;
  const filtered = url.q.trim() !== '' || url.where !== null;
  const loaded = list.data !== undefined && !list.isPlaceholderData;

  // The last coupon of the last page is gone.
  const pastTheEnd = loaded && coupons.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, where: null, page: null });
  const ask = (action: CouponAction, coupon: Coupon) => {
    setProblem(null);
    setAsked({ action, coupon });
  };
  const Dialog = asked && DIALOGS[asked.action];

  return (
    <PageContainer
      pageTitle='Coupons'
      pageDescription='Codes that customers use in the cart, and how often they did.'
      pageHeaderAction={
        <>
          <Link href={COUPON_REPORT_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
            Usage report
          </Link>
          {abilities.canCreate && <AddLink variant='default' />}
        </>
      }
    >
      <div className='flex flex-col gap-4'>
        {problem && <ActionProblemBanner {...problem} />}
        {!abilities.allCities && abilities.canEdit && stores.length > 0 && (
          <AuthBanner tone='info'>
            <strong>
              You can change coupons that are only for {shortListOf(ownPlaces(stores, abilities))}.
            </strong>{' '}
            Coupons for all cities belong to the head office.
          </AuthBanner>
        )}
        {content()}
      </div>
      <CouponHistoryPanel couponId={url.history} onClose={() => void setUrl({ history: null })} />
      {asked && Dialog && (
        <Dialog
          coupon={asked.coupon}
          onFailed={(error) => setProblem({ ...asked, error })}
          onClose={() => setAsked(null)}
        />
      )}
    </PageContainer>
  );

  function content() {
    if (list.isError && !list.data) {
      return (
        <LoadError what='the coupons' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (loaded && !filtered && counts?.all === 0) {
      return (
        <EmptyPanel
          title='No coupons yet'
          text='Make the first code. You choose what it gives, who can use it and what it can cost at most.'
        >
          {abilities.canCreate && <AddLink variant='outline' />}
        </EmptyPanel>
      );
    }
    return (
      <LineTabs
        label='Coupons'
        tabs={TABS.map((tab) => ({ ...tab, count: counts?.[tab.value] }))}
        value={url.status}
        onChange={(status) => void setUrl({ status, page: null })}
      >
        <ListFilters
          what='coupons'
          placeholder='Search code or discount'
          search={url.q}
          active={url.where === null ? 0 : 1}
          onSearch={onSearch}
          onClear={clear}
        >
          {(className) =>
            abilities.canViewStores && (
              <FilterSelect
                label='Where'
                value={url.where}
                options={whereOptions(stores, false)}
                onChange={(where) => void setUrl({ where, page: null })}
                className={className}
              />
            )
          }
        </ListFilters>
        {loaded && total === 0 ? (
          filtered ? (
            <EmptyPanel
              title='No coupons match'
              text={
                url.status === 'all'
                  ? 'Try another word, or clear the search.'
                  : 'Look in All, or clear the search.'
              }
            >
              <Button variant='outline' onClick={clear}>
                Clear search
              </Button>
            </EmptyPanel>
          ) : (
            <EmptyPanel
              title='No coupons here'
              text='Look in the other tabs. This one has none now.'
            />
          )
        ) : (
          <div
            className={cn(
              'flex flex-col gap-4 transition-opacity',
              list.isPlaceholderData && 'opacity-60'
            )}
          >
            <CouponsTable
              coupons={coupons}
              loading={list.isPending}
              menu={(coupon) => (
                <CouponRowMenu
                  coupon={coupon}
                  abilities={abilities}
                  onHistory={() => void setUrl({ history: coupon.id })}
                  onSwitchOff={() => ask('switch_off', coupon)}
                  onSwitchOn={() => ask('switch_on', coupon)}
                  onDelete={() => ask('delete', coupon)}
                />
              )}
            />
            <ListFooter
              summary={list.isPending ? 'Loading…' : countOf(total, 'coupon')}
              total={total}
              page={url.page}
              size={DEFAULT_PAGE_SIZE}
              sizes={[DEFAULT_PAGE_SIZE]}
              onChange={({ page }) => void setUrl({ page })}
            />
          </div>
        )}
      </LineTabs>
    );
  }
}

const AddLink = ({ variant }: { variant: 'default' | 'outline' }) => (
  <Link href={newCouponHref()} className={cn(buttonVariants({ variant }))}>
    + Add coupon
  </Link>
);
