'use client';

import { useQueryStates } from 'nuqs';
import { useCallback } from 'react';
import { Skeleton } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { shortListOf } from '../../settings/lib/text';
import { usePriceStores } from '../../shared/api/use-price-stores';
import type { CouponAbilities } from '../../types';
import { useCoupon } from '../api/use-coupon';
import { ownPlaces } from '../lib/own-places';
import { reportDays } from '../lib/report-days';
import { reportUrlState } from '../lib/url-state';
import { AllCouponsReport } from './all-coupons-report';
import { CouponProblem } from './coupon-problem';
import { CouponCard, OneCouponReport } from './one-coupon-report';
import { ReportFilters } from './report-filters';

/** PRC-W3.3 what coupons cost, and the orders behind one of them. */
export function CouponReportPage({ abilities }: { abilities: CouponAbilities }) {
  const [url, setUrl] = useQueryStates(reportUrlState, { history: 'replace' });
  const stores = usePriceStores(abilities.canViewStores).data ?? [];
  const one = useCoupon(url.coupon);
  const coupon = url.coupon === null ? undefined : one.data;
  const days = reportDays(url);
  const problem = 'problem' in days ? days.problem : null;
  const setPage = useCallback((page: number | null) => void setUrl({ page }), [setUrl]);
  const longer = () => void setUrl({ range: '30d', from: null, to: null, page: null });

  if (url.coupon !== null && !coupon && one.isError) {
    return (
      <CouponProblem title='Coupon usage' error={one.error} onRetry={() => void one.refetch()} />
    );
  }
  const params = { ...('problem' in days ? {} : days), where: url.where };
  return (
    <PageContainer
      pageTitle={coupon ? `Uses of ${coupon.code}` : 'Coupon usage'}
      pageDescription='What customers saved with coupons, and what they bought.'
    >
      <div className='flex flex-col gap-4'>
        {coupon && <CouponCard coupon={coupon} />}
        <ReportFilters
          values={url}
          problem={problem}
          code={coupon?.code}
          stores={stores}
          canPickPlace={abilities.canViewStores}
          onChange={(change) =>
            void setUrl({ ...change, page: null, ...('coupon' in change ? { use: null } : {}) })
          }
        />
        {!abilities.allCities && stores.length > 0 && (
          <AuthBanner tone='info'>
            You see orders of {shortListOf(ownPlaces(stores, abilities))}.
          </AuthBanner>
        )}
        {problem === null && results()}
      </div>
    </PageContainer>
  );

  function results() {
    if (url.coupon === null) {
      return (
        <AllCouponsReport
          params={params}
          range={url.range}
          // With a step back in the browser to the list of coupons.
          onOpen={(id) => void setUrl({ coupon: id, page: null }, { history: 'push' })}
          onLongerPeriod={longer}
        />
      );
    }
    if (!coupon) return <Skeleton role='status' aria-label='Loading coupon' className='h-64' />;
    return (
      <OneCouponReport
        coupon={coupon}
        params={params}
        range={url.range}
        tab={url.use}
        page={url.page}
        linkOrders={abilities.canOpenOrders}
        onTab={(use) => void setUrl({ use, page: null })}
        onPage={setPage}
        onLongerPeriod={longer}
      />
    );
  }
}
