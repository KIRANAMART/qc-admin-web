'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { buttonVariants } from '@kiranamart/ui-web';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { LineTabs } from '../../shared/components/line-tabs';
import { couponHref } from '../../shared/lib/paths';
import type { Coupon, CouponUseStatus } from '../../types';
import type { CouponReportParams } from '../api/use-coupon-report';
import { useCouponUses } from '../api/use-coupon-uses';
import { offerText, usedText, validText, whereText } from '../lib/coupon-text';
import type { ReportRange } from '../lib/url-state';
import { CouponStatusBadge } from './coupon-status-badge';
import { NoUses } from './no-uses';
import { UsageTiles } from './usage-tiles';
import { UsesTable } from './uses-table';

export type UseTab = 'all' | 'counted' | 'back';

const STATUS: Record<UseTab, CouponUseStatus | undefined> = {
  all: undefined,
  counted: 'counted',
  back: 'given_back'
};

/** The header card of the coupon; its limit counts the uses of all cities and days. */
export const CouponCard = ({ coupon }: { coupon: Coupon }) => (
  <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4'>
    <div className='flex min-w-0 flex-col gap-1'>
      <span className='flex flex-wrap items-center gap-2 font-semibold'>
        {coupon.code} <CouponStatusBadge status={coupon.status} />
      </span>
      <span className='text-muted-foreground text-sm'>
        {offerText(coupon)}, {validText(coupon)}, {whereText(coupon)}. Used {usedText(coupon)}
      </span>
    </div>
    <Link href={couponHref(coupon.id)} className={cn(buttonVariants({ variant: 'outline' }))}>
      Open coupon
    </Link>
  </div>
);

export function OneCouponReport({
  coupon,
  params,
  range,
  tab,
  page,
  linkOrders,
  onTab,
  onPage,
  onLongerPeriod
}: {
  coupon: Coupon;
  params: CouponReportParams;
  range: ReportRange;
  tab: UseTab;
  page: number;
  linkOrders: boolean;
  onTab: (tab: UseTab) => void;
  onPage: (page: number | null) => void;
  onLongerPeriod: () => void;
}) {
  const uses = useCouponUses(
    { couponId: coupon.id, ...params, status: STATUS[tab], page, perPage: DEFAULT_PAGE_SIZE },
    true
  );
  const { data, isPlaceholderData: old } = uses;
  const usage = data?.meta.usage;
  const rows = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const pastTheEnd = data !== undefined && !old && rows.length === 0 && total > 0 && page > 1;
  useEffect(() => {
    if (pastTheEnd) onPage(null);
  }, [pastTheEnd, onPage]);

  if (uses.isError && !data) {
    return <LoadError what='the report' error={uses.error} onRetry={() => void uses.refetch()} />;
  }
  if (usage && !old && usage.orders + usage.given_back === 0) {
    return <NoUses coupon={coupon} range={range} onLongerPeriod={onLongerPeriod} />;
  }
  return (
    <>
      <UsageTiles usage={usage} faded={old} />
      <LineTabs<UseTab>
        label='Orders'
        tabs={[
          { value: 'all', label: 'All', count: usage && usage.orders + usage.given_back },
          { value: 'counted', label: 'Counted', count: usage?.orders },
          { value: 'back', label: 'Given back', count: usage?.given_back }
        ]}
        value={tab}
        onChange={onTab}
      >
        {data && !old && total === 0 ? (
          <p className='text-muted-foreground text-sm'>No orders in this tab.</p>
        ) : (
          <div className={cn('flex flex-col gap-3 transition-opacity', old && 'opacity-60')}>
            <UsesTable uses={rows} loading={!data} linkOrders={linkOrders} />
            {data && (
              <ListFooter
                summary={countOf(total, 'order')}
                total={total}
                page={page}
                size={DEFAULT_PAGE_SIZE}
                sizes={[DEFAULT_PAGE_SIZE]}
                onChange={(next) => onPage(next.page)}
              />
            )}
          </div>
        )}
      </LineTabs>
    </>
  );
}
