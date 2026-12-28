'use client';

import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { usePriceStores } from '../../shared/api/use-price-stores';
import type { CouponAbilities } from '../../types';
import { useCouponForEdit } from '../api/use-coupon-for-edit';
import { whereText } from '../lib/coupon-text';
import { CouponForm } from './coupon-form';
import { CouponFormSkeleton } from './coupon-form-skeleton';
import { CouponProblem } from './coupon-problem';
import { CouponStatusBadge } from './coupon-status-badge';

/** Loads the coupon, then shows the shared form: to change it, or only to look at it. */
export function CouponEdit({ id, abilities }: { id: string; abilities: CouponAbilities }) {
  const query = useCouponForEdit(id);
  const stores = usePriceStores(abilities.canViewStores);
  // The form keeps the values it started with; a new key starts it again after a reload.
  const [reloads, setReloads] = useState(0);
  const reload = async () => {
    const { isSuccess } = await query.refetch();
    if (isSuccess) setReloads((n) => n + 1);
  };

  const coupon = query.data;
  if (!coupon && query.isError) {
    return (
      <CouponProblem title='Edit coupon' error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  if (!coupon || stores.isLoading) return <CouponFormSkeleton title='Edit coupon' />;
  const canChange = coupon.can_change && abilities.canEdit;
  return (
    <PageContainer
      pageTitle={canChange ? `Edit ${coupon.code}` : coupon.code}
      pageDescription={whereText(coupon)}
      pageHeaderAction={<CouponStatusBadge status={coupon.status} />}
    >
      <CouponForm
        key={reloads}
        coupon={coupon}
        stores={stores.data ?? []}
        abilities={abilities}
        onReload={() => void reload()}
      />
    </PageContainer>
  );
}
