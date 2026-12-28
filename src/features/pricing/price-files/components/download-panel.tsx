'use client';

import { useState } from 'react';
import { Button, Skeleton, toast } from '@kiranamart/ui-web';
import { SearchPicker } from '@/components/search-picker';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { FilterSelect } from '@/components/filter-select';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { BrandFilter } from '@/features/products/components/brand-filter';
import { CategoryFilter } from '@/features/products/components/category-filter';
import { LoadError } from '@/features/staff-users/components/load-error';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import { usePriceStores } from '../../shared/api/use-price-stores';
import { storeName } from '../../shared/lib/pack-size';
import type { PricingAbilities } from '../../types';
import { useDownloadPrices } from '../api/use-download-prices';
import { useDownloadSize } from '../api/use-download-size';

export interface DownloadChoice {
  /** Code of a store, or "city:<id>"; null = all. */
  store: string | null;
  category: string | null;
  brand: string | null;
  only: 'no_price' | 'hand' | null;
}

interface Props {
  choice: DownloadChoice;
  onChange: (change: Partial<DownloadChoice>) => void;
  abilities: PricingAbilities;
  onClose: () => void;
}

/** "Download prices" (?panel=download). The filters come along from the price list. */
export function DownloadPanel({ open, ...props }: Props & { open: boolean }) {
  return (
    <MasterPanel
      open={open}
      title='Download prices'
      description='One row per pack size and store. Change the numbers and upload the file again.'
      onClose={props.onClose}
    >
      <DownloadForm {...props} />
    </MasterPanel>
  );
}

const ALL = '';

function DownloadForm({ choice, onChange, abilities, onClose }: Props) {
  const stores = usePriceStores();
  const [search, setSearch] = useState('');
  const download = useDownloadPrices();
  const all = stores.data ?? [];
  const store = all.find(({ code }) => code === choice.store);
  const city = all.find((one) => `city:${one.city.id}` === choice.store)?.city;
  const filters = {
    storeId: store?.id ?? null,
    cityId: city?.id ?? null,
    categoryId: choice.category,
    brandId: choice.brand,
    only: choice.only
  };
  // The place of the link is not known before the stores are there.
  const size = useDownloadSize(filters, choice.store === null || stores.data !== undefined);
  const {
    rows = 0,
    pack_sizes: packSizes = 0,
    stores: inStores = 0,
    max_rows: max = 0
  } = size.data ?? {};
  const tooLarge = rows > max;
  const problem =
    download.error && toProblem(download.error, "The download didn't work. Try again.");

  const words = search.trim().toLowerCase();
  const places = [
    { value: ALL, label: 'All stores' },
    ...[...new Map(all.map((one) => [one.city.id, one.city.name]))].map(([id, name]) => ({
      value: `city:${id}`,
      label: name,
      hint: 'City'
    })),
    ...all.map((one) => ({ value: one.code, label: storeName(one), hint: one.city.name }))
  ].filter(({ label }) => label.toLowerCase().includes(words));

  return (
    <form
      aria-label='Download prices'
      className='flex flex-1 flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        download.mutate(filters, {
          onSuccess: () => {
            toast.success('The file is downloaded');
            onClose();
          }
        });
      }}
    >
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      <fieldset disabled={download.isPending} className='flex min-w-0 flex-col gap-3'>
        <SearchPicker
          label='Stores'
          text={`Stores: ${store ? storeName(store) : (city?.name ?? 'All')}`}
          value={choice.store ?? ALL}
          options={places}
          search={search}
          onSearch={setSearch}
          searchPlaceholder='Search cities and stores'
          onPick={(value) => onChange({ store: value || null })}
          message={places.length === 0 ? 'Nothing matches.' : null}
          className='w-full'
        />
        {abilities.canViewCategories && (
          <CategoryFilter
            value={choice.category}
            onChange={(category) => onChange({ category })}
            className='w-full'
          />
        )}
        {abilities.canViewBrands && (
          <BrandFilter
            value={choice.brand}
            onChange={(brand) => onChange({ brand })}
            withNoBrand={false}
            className='w-full'
          />
        )}
        <FilterSelect
          label='Prices'
          value={choice.only}
          options={[
            { value: 'no_price', label: 'Only without a price' },
            { value: 'hand', label: 'Only set by hand' }
          ]}
          onChange={(only) => onChange({ only })}
          className='w-full'
        />
      </fieldset>
      <div aria-live='polite' className='text-sm'>
        {size.isError && !size.data ? (
          <LoadError
            what='the number of rows'
            error={size.error}
            onRetry={() => void size.refetch()}
          />
        ) : !size.data ? (
          <Skeleton className='h-10' />
        ) : rows === 0 ? (
          <strong>No prices match</strong>
        ) : tooLarge ? (
          <AuthBanner tone='warning'>
            <p>
              <strong>{countOf(rows, 'row')}, too many for one file.</strong> Pick one city or
              category. Up to {countOf(max, 'row')} fit.
            </p>
          </AuthBanner>
        ) : (
          <>
            <strong className='block'>{countOf(rows, 'row')}</strong>
            <span className='text-muted-foreground'>
              {countOf(packSizes, 'pack size')} in {countOf(inStores, 'store')}
            </span>
          </>
        )}
      </div>
      <div className='bg-popover sticky bottom-0 mt-auto flex flex-col gap-3 border-t py-4 sm:flex-row'>
        <Button
          type='submit'
          loading={download.isPending}
          disabled={
            download.isPending || !size.data || size.isPlaceholderData || rows === 0 || tooLarge
          }
        >
          {download.isPending ? 'Preparing…' : 'Download CSV'}
        </Button>
        <Button type='button' variant='outline' disabled={download.isPending} onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
