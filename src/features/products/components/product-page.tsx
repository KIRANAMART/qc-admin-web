'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, buttonVariants, Skeleton } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { useProduct } from '../api/use-product';
import { toTarget, useProductActions } from '../hooks/use-product-actions';
import { editProductHref, PRODUCTS_PATH } from '../lib/paths';
import type { ProductAbilities } from '../types';
import { ProductBanner } from './product-banner';
import { ProductChangesCard } from './product-changes-card';
import { ProductDetailsCard } from './product-details-card';
import { ProductImagesCard } from './product-images-card';
import { ProductLabelCard } from './product-label-card';
import { BackToProducts, ProductNotFound } from './product-not-found';
import { ProductPackSizesCard } from './product-pack-sizes-card';
import { ProductRowMenu } from './product-row-menu';
import { ProductStatusBadge } from './product-status-badge';
import { ProductTaxCard } from './product-tax-card';

const COLUMNS = 'grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]';

/** CAT-W2.3 everything about one product. Changes happen in the form or by the buttons on top. */
export function ProductPage({ id, abilities }: { id: string; abilities: ProductAbilities }) {
  const router = useRouter();
  const { data: product, error, refetch } = useProduct(id);
  const actions = useProductActions({ onDeleted: () => router.push(PRODUCTS_PATH) });

  if (error instanceof ApiError && error.status === 404) return <ProductNotFound />;
  if (!product) {
    return (
      <PageContainer pageTitle='Product' pageDescription='Images, pack sizes, tax and label.'>
        {error ? (
          <div className='flex flex-col items-start gap-3'>
            <LoadError what='this product' error={error} onRetry={() => void refetch()} />
            <BackToProducts />
          </div>
        ) : (
          <div role='status' aria-label='Loading product' className={COLUMNS}>
            <div className='flex flex-col gap-6'>
              <Skeleton className='h-48' />
              <Skeleton className='h-40' />
              <Skeleton className='h-56' />
            </div>
            <div className='flex flex-col gap-6'>
              <Skeleton className='h-32' />
              <Skeleton className='h-56' />
            </div>
          </div>
        )}
      </PageContainer>
    );
  }

  const { status, number, name } = product;
  const show = () => actions.show(toTarget(product));
  const incomplete = product.missing.length > 0;
  return (
    <PageContainer
      pageTitle={name}
      pageDescription={number}
      pageHeaderAction={
        <div className='flex flex-wrap items-center gap-2'>
          <ProductStatusBadge status={status} />
          {abilities.canEdit && status === 'draft' && (
            <Button
              variant='outline'
              disabled={incomplete}
              title={incomplete ? 'Fill in what is missing first' : undefined}
              loading={actions.busy}
              onClick={show}
            >
              Make active
            </Button>
          )}
          {abilities.canEdit && status === 'hidden' && (
            <Button variant='outline' loading={actions.busy} onClick={show}>
              Show again
            </Button>
          )}
          {abilities.canEdit && (
            <Link href={editProductHref(number)} className={buttonVariants()}>
              Edit
            </Link>
          )}
          <ProductRowMenu
            product={product}
            abilities={abilities}
            onShow={show}
            onHide={() => actions.hide(toTarget(product))}
            onDelete={() => actions.remove(toTarget(product))}
          />
        </div>
      }
    >
      <div className='flex flex-col gap-6'>
        <ProductBanner product={product} abilities={abilities} />
        <div className={COLUMNS}>
          <div className='flex min-w-0 flex-col gap-6'>
            <ProductImagesCard product={product} />
            <ProductPackSizesCard product={product} />
            <ProductDetailsCard product={product} abilities={abilities} />
          </div>
          <div className='flex min-w-0 flex-col gap-6'>
            <ProductTaxCard product={product} abilities={abilities} />
            <ProductLabelCard product={product} />
            <ProductChangesCard product={product} abilities={abilities} />
          </div>
        </div>
      </div>
      {actions.dialogs}
    </PageContainer>
  );
}
