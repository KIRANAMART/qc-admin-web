'use client';

import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { useCouponReport, type CouponReportParams } from '../api/use-coupon-report';
import type { ReportRange } from '../lib/url-state';
import { NoUses } from './no-uses';
import { UsageTable } from './usage-table';
import { UsageTiles } from './usage-tiles';

export function AllCouponsReport({
  params,
  range,
  onOpen,
  onLongerPeriod
}: {
  params: CouponReportParams;
  range: ReportRange;
  onOpen: (couponId: string) => void;
  onLongerPeriod: () => void;
}) {
  const report = useCouponReport(params, true);
  const { data, isPlaceholderData: old } = report;
  if (report.isError && !data) {
    return (
      <LoadError what='the report' error={report.error} onRetry={() => void report.refetch()} />
    );
  }
  if (data && !old && data.coupons.length === 0) {
    return <NoUses range={range} onLongerPeriod={onLongerPeriod} />;
  }
  return (
    <>
      <UsageTiles usage={data?.total} faded={old} />
      <div className={cn('flex flex-col gap-3 transition-opacity', old && 'opacity-60')}>
        <UsageTable rows={data?.coupons ?? []} loading={!data} onOpen={onOpen} />
        <p className='text-muted-foreground text-sm' aria-live='polite'>
          {data
            ? `${countOf(data.coupons.length, 'coupon')}, only those used in these days`
            : 'Loading…'}
        </p>
      </div>
    </>
  );
}
