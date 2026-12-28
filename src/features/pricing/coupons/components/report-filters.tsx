'use client';

import { FilterSelect } from '@/components/filter-select';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { todayInIst } from '@/features/audit-log/lib/url-state';
import { OwnDates } from '../../history/components/date-filter';
import { whereOptions } from '../../rules/components/where-field';
import type { PriceStore } from '../../types';
import { REPORT_RANGE_LABELS, REPORT_RANGES, type ReportRange } from '../lib/url-state';
import { CouponPicker } from './coupon-picker';

export interface ReportFilterValues {
  range: ReportRange;
  from: string | null;
  to: string | null;
  coupon: string | null;
  where: string | null;
}

/** Days, coupon and place. All numbers and rows below follow them. */
export function ReportFilters({
  values,
  problem,
  code,
  stores,
  canPickPlace,
  onChange
}: {
  values: ReportFilterValues;
  /** Of the own dates. */
  problem: string | null;
  /** Of the chosen coupon, once it is loaded. */
  code: string | undefined;
  stores: PriceStore[];
  canPickPlace: boolean;
  onChange: (change: Partial<ReportFilterValues>) => void;
}) {
  const setRange = (range: ReportRange) => {
    const own = range === 'custom' ? todayInIst() : null;
    onChange({ range, from: own, to: own });
  };
  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-wrap gap-2'>
        <NativeSelect
          aria-label='Ordered'
          value={values.range}
          onChange={(e) => setRange(e.target.value as ReportRange)}
        >
          {REPORT_RANGES.map((range) => (
            <NativeSelectOption key={range} value={range}>
              Ordered: {REPORT_RANGE_LABELS[range]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <CouponPicker
          couponId={values.coupon}
          code={code}
          onChange={(coupon) => onChange({ coupon })}
        />
        {canPickPlace && (
          <FilterSelect
            label='Where'
            value={values.where}
            options={whereOptions(stores, false)}
            onChange={(where) => onChange({ where })}
          />
        )}
      </div>
      {values.range === 'custom' && (
        <OwnDates from={values.from} to={values.to} problem={problem} onChange={onChange} />
      )}
    </div>
  );
}
