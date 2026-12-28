'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Badge, Button, buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { formatPaise } from '@/features/products/lib/money';
import { cn } from '@/lib/utils';
import { Tiles } from '../../shared/components/tiles';
import { editSupplierHref, orderFromSupplierHref } from '../../shared/lib/paths';
import type { BuyingAbilities } from '../../types';
import { useSupplier } from '../api/use-supplier';
import { useSwitchOn } from '../hooks/use-switch-on';
import { LastBought } from './last-bought';
import { LicenceBanner } from './licence-banner';
import { SupplierDetails } from './supplier-details';
import { SupplierOrders } from './supplier-orders';
import { SupplierProblem } from './supplier-problem';
import { SwitchOffDialog } from './switch-off-dialog';

/** One supplier: how well it delivers, what we bought last, and its papers (INV-W2.1). */
export function SupplierPage({ id, abilities }: { id: string; abilities: BuyingAbilities }) {
  const { data, isError, error, refetch } = useSupplier(id);
  const { switchOn, pending } = useSwitchOn();
  const [asksOff, setAsksOff] = useState(false);
  if (isError && !data) return <SupplierProblem error={error} onRetry={() => void refetch()} />;
  if (!data) {
    return (
      <PageContainer pageTitle='Supplier'>
        <FormSkeleton label='Loading supplier' className='max-w-4xl sm:grid-cols-2' />
      </PageContainer>
    );
  }
  const { supplier, came_in_percent: came, late_deliveries: late, last_products } = data;
  return (
    <PageContainer
      pageTitle={supplier.name}
      pageDescription={supplier.number}
      pageHeaderAction={
        <div className='flex flex-wrap items-center gap-2'>
          {!supplier.active && <Badge variant='outline'>Switched off</Badge>}
          {abilities.canEditSuppliers && (
            <>
              <Link
                href={editSupplierHref(supplier.id)}
                className={cn(buttonVariants({ variant: 'outline' }))}
              >
                Edit
              </Link>
              {supplier.active ? (
                <Button variant='outline' onClick={() => setAsksOff(true)}>
                  Switch off
                </Button>
              ) : (
                <Button loading={pending} onClick={() => void switchOn(supplier)}>
                  Switch on
                </Button>
              )}
            </>
          )}
          {abilities.canCreateOrders && supplier.active && (
            <Link href={orderFromSupplierHref(supplier.id)} className={buttonVariants()}>
              New purchase order
            </Link>
          )}
        </div>
      }
    >
      <div className='flex flex-col gap-4'>
        <LicenceBanner supplier={supplier} />
        <Tiles
          label={`${supplier.name} in numbers`}
          tiles={[
            {
              label: 'Open orders',
              value: supplier.open_orders,
              hint: 'Drafts and what is still to come'
            },
            {
              label: 'Bought',
              value: formatPaise(supplier.bought_paise),
              hint: 'Last 90 days, with GST'
            },
            {
              label: 'Pieces that came',
              value: came === null ? '-' : `${came}%`,
              hint: 'Of ordered, 90 days'
            },
            { label: 'Late deliveries', value: late, hint: 'Last 90 days' }
          ]}
        />
        <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]'>
          <div className='flex min-w-0 flex-col gap-4'>
            <LastBought products={last_products} />
            {abilities.canViewOrders && <SupplierOrders supplierId={supplier.id} />}
          </div>
          <SupplierDetails supplier={supplier} />
        </div>
      </div>
      {asksOff && <SwitchOffDialog supplier={supplier} onClose={() => setAsksOff(false)} />}
    </PageContainer>
  );
}
