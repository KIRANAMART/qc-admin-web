'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonVariants, toast } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { handleApiError } from '@/lib/api/handle-api-error';
import { cn } from '@/lib/utils';
import { DeleteDialog } from '../../shared/components/delete-dialog';
import { ListFilters } from '../../shared/components/list-filters';
import { ListFooter } from '../../shared/components/list-footer';
import { MasterRowMenu } from '../../shared/components/master-row-menu';
import { CATALOG_STATUSES, countOf, STATUS_LABELS } from '../../shared/lib/format';
import { productsHref } from '../../shared/lib/paths';
import type { CatalogAbilities } from '../../shared/types';
import { useBrandList } from '../api/use-brand-list';
import { useDeleteBrand } from '../api/use-delete-brand';
import { useUpdateBrand } from '../api/use-update-brand';
import { hideText } from '../lib/format';
import { editBrandHref, NEW_BRAND_PATH } from '../lib/paths';
import { brandUrlState, type BrandSort } from '../lib/url-state';
import { brandToInput } from '../schemas/brand';
import type { Brand } from '../types';
import { BrandCards } from './brand-cards';
import { BrandsTable } from './brands-table';

const STATUS_OPTIONS = CATALOG_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }));
const REGISTERED_OPTIONS = [
  { value: 'yes' as const, label: 'Yes' },
  { value: 'no' as const, label: 'No' }
];

/** CAT-W1.2 brands list: search, filters, sort and paging, all kept in the URL. */
export function BrandsView({ abilities }: { abilities: CatalogAbilities }) {
  const router = useRouter();
  const [url, setUrl] = useQueryStates(brandUrlState, { history: 'replace' });
  const list = useBrandList({
    search: url.q,
    status: url.status,
    registered: url.registered,
    sort: url.sort,
    direction: url.dir,
    page: url.page,
    perPage: url.size
  });
  const update = useUpdateBrand();
  const remove = useDeleteBrand();
  const [toHide, setToHide] = useState<Brand | null>(null);
  const [toDelete, setToDelete] = useState<Brand | null>(null);

  const brands = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const active = [url.status, url.registered].filter((value) => value !== null).length;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const noneAtAll = loaded && total === 0 && url.q.trim() === '' && active === 0;

  // A shared link, or deleting the last brand of a page, can point past the end.
  const pastTheEnd = loaded && brands.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, status: null, registered: null, page: null });
  const onSort = (by: BrandSort) =>
    void setUrl({
      sort: by,
      dir: url.sort === by && url.dir === 'asc' ? 'desc' : 'asc',
      page: null
    });

  async function switchStatus(brand: Brand) {
    const status = brand.status === 'active' ? 'hidden' : 'active';
    try {
      await update.mutateAsync({ brand, input: { ...brandToInput(brand), status } });
      toast.success(
        status === 'hidden' ? `${brand.name} is hidden` : `${brand.name} is active again`
      );
    } catch (error) {
      void handleApiError(error, undefined, 'mutation');
    }
    setToHide(null);
  }

  const { canEdit, canDelete, canViewProducts, canViewHistory } = abilities;
  const menu = (brand: Brand) => (
    <MasterRowMenu
      record={brand}
      open={
        canEdit ? { label: 'Edit', onClick: () => router.push(editBrandHref(brand.id)) } : undefined
      }
      productsHref={canViewProducts ? productsHref('brand', brand.id) : undefined}
      canViewHistory={canViewHistory}
      switchLabel={brand.status === 'active' ? 'Hide' : 'Show'}
      onSwitch={
        canEdit
          ? () => {
              if (brand.status === 'active' && brand.products > 0) setToHide(brand);
              else void switchStatus(brand);
            }
          : undefined
      }
      onDelete={canDelete ? () => setToDelete(brand) : undefined}
    />
  );

  const results = () => {
    if (list.isError && !list.data) {
      return <LoadError what='brands' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (loaded && total === 0) {
      return (
        <EmptyPanel title='No brands match' text='Try another name or clear the filters.'>
          <Button variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </EmptyPanel>
      );
    }
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <div className='hidden md:block'>
            <BrandsTable
              brands={brands}
              loading={list.isPending}
              sort={{ by: url.sort, direction: url.dir }}
              onSort={onSort}
              abilities={abilities}
              menu={menu}
            />
          </div>
          <div className='md:hidden'>
            <BrandCards brands={brands} loading={list.isPending} canEdit={canEdit} menu={menu} />
          </div>
        </div>
        <ListFooter
          summary={list.isPending ? 'Loading…' : countOf(total, 'brand')}
          total={total}
          page={url.page}
          size={url.size}
          onChange={(next) => void setUrl(next)}
        />
      </>
    );
  };

  return (
    <PageContainer
      pageTitle='Brands'
      pageDescription='The brands you sell, shared by every city.'
      pageHeaderAction={
        abilities.canCreate && !noneAtAll ? <AddBrandLink label='+ Add brand' /> : undefined
      }
    >
      {noneAtAll ? (
        <EmptyPanel
          title='No brands yet'
          text='Add the brands you sell. Loose items like vegetables need no brand.'
        >
          {abilities.canCreate && <AddBrandLink label='Add your first brand' />}
        </EmptyPanel>
      ) : (
        <div className='flex flex-col gap-4'>
          <ListFilters
            what='brands'
            placeholder='Search brands'
            search={url.q}
            active={active}
            onSearch={onSearch}
            onClear={clear}
          >
            {(className) => (
              <>
                <FilterSelect
                  label='Status'
                  value={url.status}
                  options={STATUS_OPTIONS}
                  onChange={(status) => void setUrl({ status, page: null })}
                  className={className}
                />
                <FilterSelect
                  label='Registered'
                  value={url.registered}
                  options={REGISTERED_OPTIONS}
                  onChange={(registered) => void setUrl({ registered, page: null })}
                  className={className}
                />
              </>
            )}
          </ListFilters>
          {results()}
        </div>
      )}

      <ConfirmDialog
        open={toHide !== null}
        title={`Hide ${toHide?.name ?? ''}?`}
        confirmLabel='Hide brand'
        destructive
        saving={update.isPending}
        onConfirm={() => toHide && void switchStatus(toHide)}
        onCancel={() => setToHide(null)}
      >
        {toHide && hideText(toHide)}
      </ConfirmDialog>
      <DeleteDialog
        what='brand'
        target={
          toDelete && {
            name: toDelete.name,
            question:
              "No product uses this brand. It leaves this list and can't be brought back from the portal. The change history stays.",
            blocked: null,
            products: canViewProducts
              ? { label: 'View products', href: productsHref('brand', toDelete.id) }
              : null
          }
        }
        onDelete={() => remove.mutateAsync(toDelete!.id)}
        onClose={() => setToDelete(null)}
      />
    </PageContainer>
  );
}

function AddBrandLink({ label }: { label: string }) {
  return (
    <Link
      href={NEW_BRAND_PATH}
      data-mobile-full=''
      className={cn(buttonVariants(), 'max-md:w-full')}
    >
      {label}
    </Link>
  );
}
