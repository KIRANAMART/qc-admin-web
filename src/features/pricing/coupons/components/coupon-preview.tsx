'use client';

import { useSelector } from '@tanstack/react-form';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { formatPaise } from '@/features/products/lib/money';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { AmountLine } from '../../settings/components/amount-line';
import { wholeRupees } from '../../settings/lib/text';
import { couponUsesHref } from '../../shared/lib/paths';
import type { Coupon } from '../../types';
import { useCouponForm } from '../hooks/use-coupon-form';
import { discountText, inPlaces, perCustomerText, type Offer } from '../lib/coupon-text';
import { DAY_END, longMoment, toIso } from '../lib/ist';
import { discountOn, exampleItems, largestDiscount, staysFrom } from '../lib/preview';
import { placeIds, readCount, readOffer, type CouponInput } from '../schemas/coupon';

/** The right side of the form: follows what is typed. */
export function CouponPreview({
  names,
  saved
}: {
  names: ReadonlyMap<string, string>;
  /** Not for a copy: that one has no uses. */
  saved?: Coupon;
}) {
  const form = useCouponForm();
  const input = useSelector(form.store, (state) => state.values);
  const wrong = useSelector(form.store, (state) => state.submissionAttempts > 0 && !state.isValid);
  const offer = readOffer(input);
  const waiting = (first: string) => (
    <p className='text-muted-foreground text-sm'>
      {wrong ? 'Comes back when the fields are correct.' : first}
    </p>
  );
  return (
    <InfoCard title='Preview'>
      <div className='flex flex-col gap-5'>
        <Part title='What customers see'>
          {offer ? (
            <CustomerCard input={input} offer={offer} names={names} />
          ) : (
            waiting('Shows up when the discount is filled in.')
          )}
        </Part>
        {offer && (
          <Part title='Example'>
            <Example offer={offer} />
          </Part>
        )}
        <Part title='What it can cost'>
          {offer ? (
            <Cost offer={offer} limit={input.totalLimit} />
          ) : (
            waiting('Orders in total × largest discount.')
          )}
          {saved && saved.used_count > 0 && saved.discount_given_paise !== null && (
            <p className='text-muted-foreground text-sm'>
              {wholeRupees(saved.discount_given_paise)} given so far, in{' '}
              {countOf(saved.used_count, 'order')}.{' '}
              <Link href={couponUsesHref(saved.id)} className='text-primary underline'>
                See uses
              </Link>
            </p>
          )}
        </Part>
      </div>
    </InfoCard>
  );
}

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className='flex flex-col gap-2'>
    <h3 className='text-sm font-semibold'>{title}</h3>
    {children}
  </section>
);

function CustomerCard({
  input,
  offer,
  names
}: {
  input: CouponInput;
  offer: Offer;
  names: ReadonlyMap<string, string>;
}) {
  const end = toIso(input.ends);
  const often = perCustomerText(readCount(input.perCustomer));
  const places = placeIds(input).map((id) => names.get(id) ?? '');
  const lines = [
    offer.min_order_paise > 0 && `On orders from ${wholeRupees(offer.min_order_paise)}.`,
    end && `Until ${longMoment(end, DAY_END)}.`,
    often && `${often.charAt(0).toUpperCase()}${often.slice(1)}.`
  ].filter(Boolean);
  return (
    <>
      <div className='bg-card flex flex-col items-start gap-1.5 rounded-lg border p-3'>
        <span className='border-primary text-primary rounded border border-dashed px-2 py-0.5 text-xs font-bold tracking-wide break-all'>
          {input.code.trim().toUpperCase() || 'NEW CODE'}
        </span>
        <strong>{discountText(offer)}</strong>
        <span className='text-muted-foreground text-sm'>{lines.join(' ')}</span>
      </div>
      {!input.listed && (
        <p className='text-sm'>
          <strong>Not in the list.</strong> Customers type the code themselves.
        </p>
      )}
      {places.length > 0 && (
        <p className='text-muted-foreground text-sm'>
          Works for addresses in {inPlaces(input.scope, places)} only
        </p>
      )}
    </>
  );
}

function Example({ offer }: { offer: Offer }) {
  const items = exampleItems(offer.min_order_paise);
  const off = discountOn(offer, items);
  const stays = staysFrom(offer);
  return (
    <>
      <dl className='flex flex-col gap-1.5'>
        <AmountLine label='Items'>{formatPaise(items)}</AmountLine>
        <AmountLine label='Coupon'>- {formatPaise(off)}</AmountLine>
        <AmountLine label='After coupon' strong>
          {formatPaise(items - off)}
        </AmountLine>
      </dl>
      <p className='text-muted-foreground text-sm'>
        Fees are added after that and are not lowered.
        {stays !== null &&
          ` From ${wholeRupees(stays)} the discount stays ${wholeRupees(largestDiscount(offer))}.`}
      </p>
    </>
  );
}

function Cost({ offer, limit }: { offer: Offer; limit: string }) {
  const orders = readCount(limit);
  if (!orders) {
    return (
      <AuthBanner tone='warning'>
        <strong>No upper limit.</strong> Without a total limit nobody knows what this coupon will
        cost.
      </AuthBanner>
    );
  }
  const each = largestDiscount(offer);
  return (
    <>
      <strong className='text-xl'>At most {wholeRupees(orders * each)}</strong>
      <p className='text-muted-foreground text-sm'>
        {countOf(orders, 'order')} × {wholeRupees(each)}. We pay this, not the vendor.
      </p>
    </>
  );
}
