'use client';

import { useSelector } from '@tanstack/react-form';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { LicenceBanner } from '../../suppliers/components/licence-banner';
import type { Supplier } from '../../types';
import { useOrderForm } from '../hooks/use-order-form';
import type { FactsById } from '../lib/line-facts';
import { orderSum } from '../lib/order-money';

/** Hints about the supplier that never stop an order. */
export function OrderBanners({
  supplier,
  facts,
  waiting,
  disabled
}: {
  supplier: Supplier | undefined;
  facts: FactsById;
  /** Products from the low stock page that wait for a supplier. */
  waiting: number;
  disabled: boolean;
}) {
  const form = useOrderForm();
  const lines = useSelector(form.store, ({ values }) => values.lines);
  const elsewhere = lines.filter(({ id }) => facts.get(id)?.elsewhere);
  const from = new Set(elsewhere.map(({ id }) => facts.get(id)?.elsewhere));
  const { goods } = orderSum(lines, facts);
  const smallest = supplier?.min_order_paise ?? 0;
  return (
    <>
      {waiting > 0 && (
        <AuthBanner tone='info'>
          <strong>{countOf(waiting, 'product')} from the low stock page.</strong> Choose a supplier,
          then they show here with pieces and prices.
        </AuthBanner>
      )}
      {supplier && <LicenceBanner supplier={supplier} />}
      {supplier && goods > 0 && goods < smallest && (
        <AuthBanner tone='warning'>
          <strong>
            {supplier.name} delivers from {formatPaise(smallest)}.
          </strong>{' '}
          This order is {formatPaise(goods)} without GST.
        </AuthBanner>
      )}
      {elsewhere.length > 0 && elsewhere.length < lines.length && (
        <AuthBanner tone='info'>
          <p>
            <strong>
              {elsewhere.length} of {countOf(lines.length, 'product')} came from{' '}
              {from.size === 1 ? [...from][0] : 'other suppliers'} last time.
            </strong>{' '}
            <button
              type='button'
              className='font-medium underline'
              disabled={disabled}
              onClick={() =>
                form.setFieldValue(
                  'lines',
                  lines.filter((line) => !elsewhere.includes(line))
                )
              }
            >
              Leave {elsewhere.length === 1 ? 'this one' : `these ${elsewhere.length}`} out
            </button>
          </p>
        </AuthBanner>
      )}
    </>
  );
}
