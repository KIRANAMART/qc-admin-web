'use client';

import { useState } from 'react';
import { SearchPicker } from '@/components/search-picker';
import { useDebounce } from '@/hooks/use-debounce';
import { useCouponList } from '../api/use-coupon-list';
import { offerText } from '../lib/coupon-text';

const ALL = '';
const SHOWN = 20;

/** Filter of the report: all coupons, or one of them, found on the server. */
export function CouponPicker({
  couponId,
  code,
  onChange
}: {
  couponId: string | null;
  code: string | undefined;
  onChange: (couponId: string | null) => void;
}) {
  const [search, setSearch] = useState('');
  const words = useDebounce(search, 300);
  const { data, isError } = useCouponList({
    tab: 'all',
    search: words,
    where: null,
    page: 1,
    perPage: SHOWN
  });
  const found = data?.data ?? [];
  const all = { value: ALL, label: 'All coupons' };
  return (
    <SearchPicker
      label='Coupon'
      text={couponId === null ? 'All coupons' : (code ?? '…')}
      value={couponId ?? ALL}
      searchPlaceholder='Search code or discount'
      options={[
        ...(search === '' ? [all] : []),
        ...found.map((coupon) => ({
          value: coupon.id,
          label: coupon.code,
          hint: offerText(coupon)
        }))
      ]}
      search={search}
      onSearch={setSearch}
      message={
        isError
          ? "Couldn't load the coupons."
          : search !== '' && data && found.length === 0
            ? 'Nothing matches.'
            : null
      }
      more={(data?.meta.total ?? 0) > SHOWN ? 'Type to find more' : null}
      onPick={(next) => onChange(next === ALL ? null : next)}
    />
  );
}
