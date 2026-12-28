'use client';

import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { usePriceStores } from '../../shared/api/use-price-stores';
import type { CouponAbilities } from '../../types';
import { useCouponForEdit } from '../api/use-coupon-for-edit';
import { CouponForm } from './coupon-form';
import { CouponFormSkeleton } from './coupon-form-skeleton';
import { CouponProblem } from './coupon-problem';

/** A new coupon, or with `copyOf` one that starts with the values of another. */
export function CouponCreate({
  copyOf,
  abilities
}: {
  copyOf: string | null;
  abilities: CouponAbilities;
}) {
  return copyOf ? <Copy id={copyOf} abilities={abilities} /> : <Blank abilities={abilities} />;
}

function Blank({ abilities }: { abilities: CouponAbilities }) {
  const stores = usePriceStores(abilities.canViewStores);
  if (stores.isLoading) return <CouponFormSkeleton title='Add coupon' />;
  return (
    <PageContainer
      pageTitle='Add coupon'
      pageDescription='What it gives, when, where and how often.'
    >
      {stores.isError ? (
        <LoadError
          what='the cities and stores'
          error={stores.error}
          onRetry={() => void stores.refetch()}
        />
      ) : (
        <CouponForm stores={stores.data ?? []} abilities={abilities} />
      )}
    </PageContainer>
  );
}

function Copy({ id, abilities }: { id: string; abilities: CouponAbilities }) {
  const coupon = useCouponForEdit(id);
  const stores = usePriceStores(abilities.canViewStores);
  if (coupon.isError || stores.isError) {
    return (
      <CouponProblem
        title='Add coupon'
        error={coupon.error ?? stores.error}
        onRetry={() => void Promise.all([coupon.refetch(), stores.refetch()])}
      />
    );
  }
  if (!coupon.data || stores.isLoading) return <CouponFormSkeleton title='Add coupon' />;
  return (
    <PageContainer
      pageTitle={`Copy of ${coupon.data.code}`}
      pageDescription='A new coupon with the same values.'
    >
      <CouponForm copyOf={coupon.data} stores={stores.data ?? []} abilities={abilities} />
    </PageContainer>
  );
}
