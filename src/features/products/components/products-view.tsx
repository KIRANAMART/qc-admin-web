'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { productsCount } from '@/features/catalog-masters/shared/lib/format';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { useProductList } from '../api/use-product-list';
import { toTarget, useProductActions } from '../hooks/use-product-actions';
import { PRODUCT_STATUSES, STATUS_LABELS } from '../lib/format';
import { exportHref, IMPORT_PATH, NEW_PRODUCT_PATH } from '../lib/paths';
import { PRODUCT_PAGE_SIZES, productUrlState, type ProductSort } from '../lib/url-state';
import type { ProductAbilities, ProductListItem } from '../types';
import { BrandFilter } from './brand-filter';
import { CategoryFilter } from './category-filter';
import { ProductCards } from './product-cards';
import { ProductRowMenu } from './product-row-menu';
import { ProductsTable } from './products-table';
import { TaxClassChip } from './tax-class-chip';

const STATUS_OPTIONS = PRODUCT_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }));

/** CAT-W2.1 products list: search, filters, sort and paging, all kept in the URL. */
export function ProductsView({ abilities }: { abilities: ProductAbilities }) {
  const [url, setUrl] = useQueryStates(productUrlState, { history: 'replace' });
  const list = useProductList({
    search: url.q,
    categoryId: url.category,
    brandId: url.brand,
    status: url.status,
    taxClassId: url.tax_class,
    importId: url.import,
    sort: url.sort,
    direction: url.dir,
    page: url.page,
    perPage: url.size
  });
  const actions = useProductActions();

  const products = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const active = [url.category, url.brand, url.status].filter((value) => value !== null).length;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const noneAtAll =
    loaded &&
    total === 0 &&
    url.q.trim() === '' &&
    active === 0 &&
    url.tax_class === null &&
    url.import === null;

  // A shared link, or deleting the last draft of a page, can point past the end.
  const pastTheEnd = loaded && products.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () =>
    void setUrl({
      q: null,
      category: null,
      brand: null,
      status: null,
      tax_class: null,
      import: null,
      page: null
    });
  const onSort = (by: ProductSort) =>
    void setUrl({
      sort: by,
      dir: url.sort === by && url.dir === 'asc' ? 'desc' : 'asc',
      page: null
    });

  const { canCreate, canImport, canViewCategories, canViewBrands, canViewTax } = abilities;
  const menu = (product: ProductListItem) => (
    <ProductRowMenu
      inList
      product={product}
      abilities={abilities}
      onHide={() => actions.hide(toTarget(product))}
      onShow={() => actions.show(toTarget(product))}
      onDelete={() => actions.remove(toTarget(product))}
    />
  );

  const results = () => {
    if (list.isError && !list.data) {
      return <LoadError what='products' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (loaded && total === 0) {
      return (
        <EmptyPanel
          title='No products match'
          text='Try another word or code, or clear the filters.'
        >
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
            <ProductsTable
              products={products}
              loading={list.isPending}
              sort={{ by: url.sort, direction: url.dir }}
              onSort={onSort}
              menu={menu}
            />
          </div>
          <div className='md:hidden'>
            <ProductCards products={products} loading={list.isPending} menu={menu} />
          </div>
        </div>
        <ListFooter
          summary={list.isPending ? 'Loading…' : productsCount(total)}
          total={total}
          page={url.page}
          size={url.size}
          sizes={PRODUCT_PAGE_SIZES}
          onChange={(next) => void setUrl(next)}
        />
      </>
    );
  };

  return (
    <PageContainer
      pageTitle='Products'
      pageDescription='One list for every city. Stores and vendors sell from it.'
      pageHeaderAction={
        !noneAtAll && (canCreate || canImport) ? (
          <>
            {canImport && <ImportLink href={exportHref(url)} />}
            {canCreate && <AddProductLink label='+ Add product' />}
          </>
        ) : undefined
      }
    >
      {noneAtAll ? (
        <EmptyPanel
          title='No products yet'
          text='Add products one by one, or import a file with many of them.'
        >
          <div className='flex flex-wrap justify-center gap-2'>
            {canCreate && <AddProductLink label='Add your first product' />}
            {canImport && <ImportLink href={IMPORT_PATH} />}
          </div>
        </EmptyPanel>
      ) : (
        <div className='flex flex-col gap-4'>
          <ListFilters
            what='products'
            placeholder='Search name, SKU or barcode'
            search={url.q}
            active={active}
            onSearch={onSearch}
            onClear={clear}
          >
            {(className) => (
              <>
                {canViewCategories && (
                  <CategoryFilter
                    value={url.category}
                    onChange={(category) => void setUrl({ category, page: null })}
                    className={cn('md:max-w-56', className)}
                  />
                )}
                {canViewBrands && (
                  <BrandFilter
                    value={url.brand}
                    onChange={(brand) => void setUrl({ brand, page: null })}
                    className={cn('md:max-w-48', className)}
                  />
                )}
                <FilterSelect
                  label='Status'
                  value={url.status}
                  options={STATUS_OPTIONS}
                  onChange={(status) => void setUrl({ status, page: null })}
                  className={className}
                />
              </>
            )}
          </ListFilters>
          {url.tax_class && (
            <TaxClassChip
              id={url.tax_class}
              canLookUp={canViewTax}
              onRemove={() => void setUrl({ tax_class: null, page: null })}
            />
          )}
          {url.import && (
            <Button
              type='button'
              variant='secondary'
              size='sm'
              className='self-start'
              aria-label='Show all products, not only the imported ones'
              onClick={() => void setUrl({ import: null, page: null })}
            >
              Only products of one import
              <Icons.close className='size-3.5' aria-hidden='true' />
            </Button>
          )}
          {results()}
        </div>
      )}
      {actions.dialogs}
    </PageContainer>
  );
}

const AddProductLink = ({ label }: { label: string }) => (
  <Link
    href={NEW_PRODUCT_PATH}
    data-mobile-full=''
    className={cn(buttonVariants(), 'max-md:flex-1')}
  >
    {label}
  </Link>
);

const ImportLink = ({ href }: { href: string }) => (
  <Link href={href} className={cn(buttonVariants({ variant: 'outline' }), 'max-md:flex-1')}>
    Import or export
  </Link>
);
