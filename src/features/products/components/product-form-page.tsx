'use client';

import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { useProductForForm } from '../api/use-product-for-form';
import { useFormMasters } from '../hooks/use-form-masters';
import type { ProductAbilities } from '../types';
import { ProductForm } from './product-form';
import { BackToProducts, ProductNotFound } from './product-not-found';

type Mode =
  | { kind: 'new' }
  /** "Make a copy": id or number of the product to start from. */
  | { kind: 'copy'; id: string }
  | { kind: 'edit'; id: string; startAt: string | null };

const TITLES: Record<Mode['kind'], string> = {
  new: 'Add product',
  copy: 'Add product',
  edit: 'Edit product'
};

/** Loads what the form needs, then shows it: the product, the categories and the attributes. */
export function ProductFormPage({ mode, abilities }: { mode: Mode; abilities: ProductAbilities }) {
  const query = useProductForForm(mode.kind === 'new' ? null : mode.id);
  const { masters, error: mastersError, retry } = useFormMasters();
  // The form keeps the values it started with; a new key starts it again after a reload.
  const [reloads, setReloads] = useState(0);

  if (query.error instanceof ApiError && query.error.status === 404) return <ProductNotFound />;

  const product = query.data;
  if (masters && (mode.kind === 'new' || product)) {
    const editing = mode.kind === 'edit';
    return (
      <PageContainer
        pageTitle={editing ? `Edit ${product!.name}` : TITLES[mode.kind]}
        pageDescription={
          editing
            ? `${product!.number}. Changes count in every city.`
            : mode.kind === 'copy'
              ? `A copy of ${product!.name}, without its codes and images.`
              : 'A name and a category are enough for a draft.'
        }
      >
        <ProductForm
          key={reloads}
          masters={masters}
          abilities={abilities}
          product={editing ? product : undefined}
          copyOf={mode.kind === 'copy' ? product : undefined}
          startAt={editing && reloads === 0 ? mode.startAt : null}
          onReload={async () => {
            if ((await query.refetch()).isSuccess) setReloads((n) => n + 1);
          }}
        />
      </PageContainer>
    );
  }

  const error = query.error ?? mastersError;
  return (
    <PageContainer
      pageTitle={TITLES[mode.kind]}
      pageDescription='Pack sizes, images, tax and label details.'
    >
      {error ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError
            what={query.error ? 'this product' : 'the form'}
            error={error}
            onRetry={() => {
              if (query.error) void query.refetch();
              retry();
            }}
          />
          <BackToProducts />
        </div>
      ) : (
        <FormSkeleton
          label='Loading product form'
          fields={8}
          className='max-w-6xl md:grid-cols-2'
        />
      )}
    </PageContainer>
  );
}
