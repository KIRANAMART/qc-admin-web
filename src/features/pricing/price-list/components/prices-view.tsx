'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonVariants, toast } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import { Icons } from '@/components/icons';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { BrandFilter } from '@/features/products/components/brand-filter';
import { CategoryFilter } from '@/features/products/components/category-filter';
import { formatPaise } from '@/features/products/lib/money';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { cn } from '@/lib/utils';
import { LineTabs } from '../../shared/components/line-tabs';
import { packSizeName } from '../../shared/lib/pack-size';
import { newRuleHref } from '../../shared/lib/paths';
import type { PriceListItem, PriceListStatus, PriceStore, PricingAbilities } from '../../types';
import { useNewPacksOnly } from '../api/use-new-packs-only';
import { usePriceList } from '../api/use-price-list';
import { PRICE_PAGE_SIZES, priceUrlState, type PriceSort } from '../lib/url-state';
import { BackToRuleDialog } from './back-to-rule-dialog';
import { CopyDialog } from './copy-dialog';
import { PriceCards } from './price-cards';
import type { PriceActions } from './price-row-menu';
import { PriceToolbar } from './price-toolbar';
import { PricesTable } from './prices-table';
import { SetPricePanel } from './set-price-panel';
import { StorePicker } from './store-picker';

const TABS: { value: PriceListStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'no_price', label: 'No price' },
  { value: 'hand', label: 'Set by hand' },
  { value: 'below_cost', label: 'Below cost' }
];

type Dialog = { kind: 'rule' | 'copy'; items: PriceListItem[] };

/** The prices of one store: tabs, search, filters and rows, all kept in the URL. */
export function PricesView({
  stores,
  store,
  abilities
}: {
  stores: PriceStore[];
  store: PriceStore;
  abilities: PricingAbilities;
}) {
  const [url, setUrl] = useQueryStates(priceUrlState, { history: 'replace' });
  const list = usePriceList({
    storeId: store.id,
    status: url.status,
    search: url.q,
    categoryId: url.category,
    brandId: url.brand,
    ruleId: url.rule,
    sort: url.sort,
    page: url.page,
    perPage: url.size
  });
  const newPacks = useNewPacksOnly();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [newPacksOf, setNewPacksOf] = useState<PriceListItem | null>(null);
  // Ticks count for the rows on the screen only.
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const items = list.data?.data ?? [];
  const pickedItems = items.filter(({ pack_size: size }) => picked.has(size.id));

  const counts = list.data?.meta.status_counts;
  const total = list.data?.meta.total ?? 0;
  const active = [url.category, url.brand].filter((value) => value !== null).length;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const filtered = url.q.trim() !== '' || active > 0 || url.rule !== null;
  const nothingAtAll = loaded && total === 0 && !filtered && url.status === null;

  const pastTheEnd = loaded && items.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, category: null, brand: null, rule: null, page: null });

  const actions: PriceActions = {
    onSet: ({ pack_size: size }) => void setUrl({ set: size.id }),
    onBackToRule: (chosen) => setDialog({ kind: 'rule', items: chosen }),
    onCopy: (chosen) => setDialog({ kind: 'copy', items: chosen }),
    onNewPacksOnly: setNewPacksOf
  };
  const done = () => {
    setDialog(null);
    setPicked(new Set());
  };
  const onPick = (ids: string[], on: boolean) =>
    setPicked((old) => {
      const next = new Set(old);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  const confirmNewPacks = (item: PriceListItem) =>
    newPacks.mutate(
      { packSizeId: item.pack_size.id, storeId: store.id },
      {
        onSuccess: () => toast.success(`${packSizeName(item.pack_size)} sells new packs only`),
        onSettled: () => setNewPacksOf(null)
      }
    );

  const rows = {
    items,
    loading: list.isPending,
    abilities,
    picked,
    onPick,
    actions
  };

  return (
    <div className='flex flex-col gap-4'>
      <StorePicker
        stores={stores}
        store={store}
        onPick={(code) => {
          setPicked(new Set());
          void setUrl({ store: code, page: null });
        }}
      />
      {nothingAtAll ? (
        <EmptyPanel
          title='Nothing to price yet'
          text='As soon as a product in the catalog is Active, its pack sizes show here.'
        >
          {abilities.canViewProducts && (
            <Link href='/dashboard/catalog/products' className={buttonVariants()}>
              Go to products
            </Link>
          )}
        </EmptyPanel>
      ) : (
        <LineTabs
          label='Prices'
          tabs={TABS.map((tab) => ({ ...tab, count: counts?.[tab.value] }))}
          value={url.status ?? 'all'}
          onChange={(tab) => {
            setPicked(new Set());
            void setUrl({ status: tab === 'all' ? null : tab, page: null });
          }}
        >
          {url.status === 'no_price' && total > 0 && (
            <AuthBanner tone='warning'>
              <p>
                <strong>
                  {countOf(counts?.no_price ?? total, 'pack size')}{' '}
                  {(counts?.no_price ?? total) === 1
                    ? 'is not on sale here, because it has'
                    : 'are not on sale here, because they have'}{' '}
                  no price.
                </strong>{' '}
                {abilities.canCreateRules && (
                  <Link
                    href={newRuleHref(url.category)}
                    className='font-medium underline underline-offset-4'
                  >
                    Add a price rule
                  </Link>
                )}
              </p>
            </AuthBanner>
          )}
          {pickedItems.length > 0 && (
            <PriceToolbar
              count={pickedItems.length}
              onBackToRule={() => actions.onBackToRule(pickedItems)}
              onCopy={() => actions.onCopy(pickedItems)}
              onClear={() => setPicked(new Set())}
            />
          )}
          <ListFilters
            what='prices'
            placeholder='Search name, SKU or barcode'
            search={url.q}
            active={active}
            onSearch={onSearch}
            onClear={clear}
          >
            {(className) => (
              <>
                {abilities.canViewCategories && (
                  <CategoryFilter
                    value={url.category}
                    onChange={(category) => void setUrl({ category, page: null })}
                    className={cn('md:max-w-56', className)}
                  />
                )}
                {abilities.canViewBrands && (
                  <BrandFilter
                    withNoBrand={false}
                    value={url.brand}
                    onChange={(brand) => void setUrl({ brand, page: null })}
                    className={cn('md:max-w-48', className)}
                  />
                )}
                <FilterSelect
                  label='Sort'
                  value={url.sort === 'changed' ? 'changed' : null}
                  options={[{ value: 'changed', label: 'Changed last' }]}
                  onChange={(sort) => void setUrl({ sort, page: null })}
                  className={cn(className, 'md:hidden')}
                />
              </>
            )}
          </ListFilters>
          {url.rule && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='self-start'
              aria-label='Show all prices, not only those of one rule'
              onClick={() => void setUrl({ rule: null, page: null })}
            >
              Only prices of one rule
              <Icons.close className='size-3.5' aria-hidden='true' />
            </Button>
          )}
          {results()}
        </LineTabs>
      )}
      {abilities.canSetPrices && (
        <SetPricePanel
          packSizeId={url.set}
          store={store}
          abilities={abilities}
          onClose={() => void setUrl({ set: null })}
        />
      )}
      <BackToRuleDialog
        items={dialog?.kind === 'rule' ? dialog.items : null}
        onClose={() => setDialog(null)}
        onDone={done}
      />
      <CopyDialog
        items={dialog?.kind === 'copy' ? dialog.items : null}
        stores={stores}
        onClose={() => setDialog(null)}
        onDone={done}
      />
      <ConfirmDialog
        open={newPacksOf !== null}
        title='Only new packs left?'
        confirmLabel='Yes, only new packs'
        saving={newPacks.isPending}
        onConfirm={() => newPacksOf && confirmNewPacks(newPacksOf)}
        onCancel={() => setNewPacksOf(null)}
      >
        {newPacksOf && newPacksText(newPacksOf)}
      </ConfirmDialog>
    </div>
  );

  function results() {
    if (list.isError && !list.data) {
      return <LoadError what='the prices' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (loaded && total === 0) {
      return filtered ? (
        <EmptyPanel
          title='No products match'
          text='Try another name, SKU or barcode, or clear the filters.'
        >
          <Button variant='outline' onClick={clear}>
            Clear filters
          </Button>
        </EmptyPanel>
      ) : (
        <EmptyPanel {...EMPTY[url.status ?? 'hand']} />
      );
    }
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <div className='hidden md:block'>
            <PricesTable
              {...rows}
              sort={url.sort}
              onSort={(sort: PriceSort) => void setUrl({ sort, page: null })}
            />
          </div>
          <div className='md:hidden'>
            <PriceCards {...rows} />
          </div>
        </div>
        <ListFooter
          summary={list.isPending ? 'Loading…' : countOf(total, 'pack size')}
          total={total}
          page={url.page}
          size={url.size}
          sizes={PRICE_PAGE_SIZES}
          onChange={(next) => void setUrl(next)}
        />
      </>
    );
  }
}

const EMPTY: Record<PriceListStatus, { title: string; text: string }> = {
  no_price: { title: 'Everything has a price', text: 'Every active pack size can be sold here.' },
  hand: { title: 'No price is set by hand', text: 'The rules set all prices of this store.' },
  below_cost: {
    title: 'Nothing is sold below cost',
    text: 'Prices under the buying cost show here, to look at once a day.'
  }
};

const newPacksText = ({ pack_size: size, old_mrp_paise: old, store }: PriceListItem) =>
  `Packs of ${packSizeName(size)} with the old MRP of ${formatPaise(old ?? 0)} may not be sold for more than that. Say yes when none is left in ${store.name}: then the price may go up to ${formatPaise(size.mrp_paise ?? 0)}.`;
