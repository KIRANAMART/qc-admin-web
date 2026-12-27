'use client';

import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { DeleteDialog } from '../../shared/components/delete-dialog';
import { ListFilters } from '../../shared/components/list-filters';
import { ListFooter } from '../../shared/components/list-footer';
import { MasterRowMenu } from '../../shared/components/master-row-menu';
import { countOf } from '../../shared/lib/format';
import { productsHref } from '../../shared/lib/paths';
import type { CatalogAbilities } from '../../shared/types';
import { useDeleteTaxClass } from '../api/use-delete-tax-class';
import { useTaxClassList } from '../api/use-tax-class-list';
import { NEW, taxUrlState, type TaxSort } from '../lib/url-state';
import type { TaxClass } from '../types';
import { TaxClassCards } from './tax-class-cards';
import { TaxClassPanel } from './tax-class-panel';
import { TaxClassesTable } from './tax-classes-table';

/** CAT-W1.4 tax classes: list, and add / edit in a side panel. All of it is in the URL. */
export function TaxClassesView({ abilities }: { abilities: CatalogAbilities }) {
  const [url, setUrl] = useQueryStates(taxUrlState, { history: 'replace' });
  const list = useTaxClassList({
    search: url.q,
    rate: url.rate,
    sort: url.sort,
    direction: url.dir,
    page: url.page,
    perPage: url.size
  });
  const remove = useDeleteTaxClass();
  const [toDelete, setToDelete] = useState<TaxClass | null>(null);

  const taxClasses = list.data?.data ?? [];
  const rates = list.data?.meta.gst_rates ?? [];
  const total = list.data?.meta.total ?? 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const noneAtAll = loaded && total === 0 && url.q.trim() === '' && url.rate === null;

  // A shared link, or deleting the last class of a page, can point past the end.
  const pastTheEnd = loaded && taxClasses.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, rate: null, page: null });
  const onSort = (by: TaxSort) =>
    void setUrl({
      sort: by,
      dir: url.sort === by && url.dir === 'asc' ? 'desc' : 'asc',
      page: null
    });
  // The Back button closes the panel.
  const open = (id: string) => void setUrl({ class: id }, { history: 'push' });
  const close = () => void setUrl({ class: null });
  // Without the right to add, ?class=new shows only the list. The rates come with the list.
  const selected =
    url.class === NEW && (!abilities.canCreate || !list.data) ? null : url.class || null;

  const { canEdit, canDelete, canViewProducts, canViewHistory } = abilities;
  const menu = (taxClass: TaxClass) => (
    <MasterRowMenu
      record={taxClass}
      open={{ label: canEdit ? 'Edit' : 'View', onClick: () => open(taxClass.id) }}
      productsHref={canViewProducts ? productsHref('tax_class', taxClass.id) : undefined}
      canViewHistory={canViewHistory}
      onDelete={canDelete ? () => setToDelete(taxClass) : undefined}
    />
  );
  const add = (label: string) => (
    <Button data-mobile-full='' className='max-md:w-full' onClick={() => open(NEW)}>
      {label}
    </Button>
  );

  const results = () => {
    if (list.isError && !list.data) {
      return (
        <LoadError what='tax classes' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (loaded && total === 0) {
      return (
        <EmptyPanel
          title='No tax classes match'
          text='Try another name or code, or clear the filters.'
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
            <TaxClassesTable
              taxClasses={taxClasses}
              loading={list.isPending}
              sort={{ by: url.sort, direction: url.dir }}
              onSort={onSort}
              onOpen={({ id }) => open(id)}
              canViewProducts={canViewProducts}
              menu={menu}
            />
          </div>
          <div className='md:hidden'>
            <TaxClassCards
              taxClasses={taxClasses}
              loading={list.isPending}
              onOpen={({ id }) => open(id)}
              menu={menu}
            />
          </div>
        </div>
        <ListFooter
          summary={list.isPending ? 'Loading…' : countOf(total, 'tax class', 'tax classes')}
          total={total}
          page={url.page}
          size={url.size}
          onChange={(next) => void setUrl(next)}
        />
      </>
    );
  };

  // A shared link can hold a rate that is no longer offered: keep it selected.
  const rateOptions = [...new Set([...rates, ...(url.rate === null ? [] : [url.rate])])]
    .toSorted((a, b) => a - b)
    .map((rate) => ({ value: String(rate), label: `${rate}%` }));

  return (
    <PageContainer
      pageTitle='Tax and HSN'
      pageDescription='An HSN code with its GST rate. The invoice takes both from here.'
      pageHeaderAction={abilities.canCreate && !noneAtAll ? add('+ Add tax class') : undefined}
    >
      {noneAtAll ? (
        <EmptyPanel
          title='No tax classes yet'
          text="A product can't go on sale without one. Ask your CA for the HSN codes and rates."
        >
          {abilities.canCreate && add('Add your first tax class')}
        </EmptyPanel>
      ) : (
        <div className='flex flex-col gap-4'>
          <ListFilters
            what='tax classes'
            placeholder='Search name or HSN code'
            search={url.q}
            active={url.rate === null ? 0 : 1}
            onSearch={onSearch}
            onClear={clear}
          >
            {(className) => (
              <FilterSelect
                label='GST rate'
                value={url.rate === null ? null : String(url.rate)}
                options={rateOptions}
                onChange={(rate) =>
                  void setUrl({ rate: rate === null ? null : Number(rate), page: null })
                }
                className={className}
              />
            )}
          </ListFilters>
          {results()}
        </div>
      )}

      <TaxClassPanel
        selected={selected}
        name={taxClasses.find(({ id }) => id === selected)?.name}
        rates={rates}
        canEdit={canEdit}
        canViewHistory={canViewHistory}
        onClose={close}
      />
      <DeleteDialog
        what='tax class'
        target={
          toDelete && {
            name: toDelete.name,
            question: 'No product uses this tax class. The change history stays.',
            blocked: null,
            products: canViewProducts
              ? { label: 'View products', href: productsHref('tax_class', toDelete.id) }
              : null
          }
        }
        onDelete={() => remove.mutateAsync(toDelete!.id)}
        onClose={() => setToDelete(null)}
      />
    </PageContainer>
  );
}
