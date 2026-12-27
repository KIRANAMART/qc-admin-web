'use client';

import { useState } from 'react';
import { Button, Skeleton, toast } from '@kiranamart/ui-web';
import { FilterSelect } from '@/components/filter-select';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { countOf, productsCount } from '@/features/catalog-masters/shared/lib/format';
import { BrandFilter } from '@/features/products/components/brand-filter';
import { CategoryFilter } from '@/features/products/components/category-filter';
import { PRODUCT_STATUSES, STATUS_LABELS } from '@/features/products/lib/format';
import { NO_BRAND } from '@/features/products/lib/url-state';
import type { ProductStatus } from '@/features/products/types';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useCreateExport } from '../api/use-create-export';
import { useExportCount } from '../api/use-export-count';
import { exportProblem } from '../lib/export-problem';
import type { ExportBody, ExportColumns, ImportAbilities } from '../types';
import { ColumnsChoice } from './columns-choice';

const STATUS_OPTIONS = PRODUCT_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }));

export interface ExportFilters {
  category: string | null;
  brand: string | null;
  status: ProductStatus | null;
}

interface Props {
  filters: ExportFilters;
  onFilter: (change: Partial<ExportFilters>) => void;
  abilities: ImportAbilities;
  onClose: () => void;
}

/** "Export products" (?panel=export). The filters are in the URL, like in the products list. */
export function ExportPanel({ open, ...props }: Props & { open: boolean }) {
  return (
    <MasterPanel
      open={open}
      title='Export products'
      description='One row per pack size. Selling prices and stock are not in it.'
      onClose={props.onClose}
    >
      <ExportForm {...props} />
    </MasterPanel>
  );
}

function ExportForm({ filters, onFilter, abilities, onClose }: Props) {
  const [columns, setColumns] = useState<ExportColumns>('all');
  const create = useCreateExport();
  // The backend can't pick products without a brand.
  const noBrand = filters.brand === NO_BRAND;
  const body: ExportBody = {
    category_id: filters.category,
    brand_id: filters.brand,
    status: filters.status
  };
  const count = useExportCount(body, !noBrand);
  const { products = 0, rows = 0, max_rows: maxRows = 0 } = count.data ?? {};
  const tooLarge = rows > maxRows;
  const ready = !noBrand && count.data !== undefined && !count.isPlaceholderData;
  const problem = create.error && exportProblem(create.error);

  return (
    <form
      aria-label='Export products'
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate(
          { ...body, columns },
          {
            onSuccess: () => {
              toast.success('Export started. It shows up in the list.');
              onClose();
            }
          }
        );
      }}
    >
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      <fieldset disabled={create.isPending} className='flex min-w-0 flex-col gap-3'>
        {abilities.canViewCategories && (
          <CategoryFilter
            value={filters.category}
            onChange={(category) => onFilter({ category })}
            className='w-full'
          />
        )}
        {abilities.canViewBrands && (
          <BrandFilter
            value={filters.brand}
            onChange={(brand) => onFilter({ brand })}
            className='w-full'
          />
        )}
        <FilterSelect
          label='Status'
          value={filters.status}
          options={STATUS_OPTIONS}
          onChange={(status) => onFilter({ status })}
          className='w-full'
        />
        <ColumnsChoice value={columns} onChange={setColumns} />
      </fieldset>
      <div aria-live='polite' className='text-sm'>
        {noBrand ? (
          <AuthBanner tone='info'>
            Products without a brand can&apos;t be exported on their own. Pick a brand, or export
            all brands.
          </AuthBanner>
        ) : count.isError && !count.data ? (
          <LoadError
            what='the number of products'
            error={count.error}
            onRetry={() => void count.refetch()}
          />
        ) : !count.data ? (
          <Skeleton className='h-5 w-48' />
        ) : products === 0 ? (
          <strong>No products match</strong>
        ) : (
          <>
            <strong>
              {productsCount(products)}, {countOf(rows, 'row')}
            </strong>
            {tooLarge && (
              <p className='text-destructive'>
                One file has up to {countOf(maxRows, 'row')}. Pick a category or a brand.
              </p>
            )}
          </>
        )}
      </div>
      <div className='bg-popover sticky bottom-0 mt-auto flex flex-col gap-3 border-t py-4 sm:flex-row'>
        <Button
          type='submit'
          loading={create.isPending}
          disabled={create.isPending || !ready || products === 0 || tooLarge}
        >
          {create.isPending ? 'Starting…' : 'Export'}
        </Button>
        <Button type='button' variant='outline' disabled={create.isPending} onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
