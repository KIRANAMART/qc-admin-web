'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { FilterSelect } from '@/components/filter-select';
import PageContainer from '@/components/layout/page-container';
import { ListFilters } from '@/features/catalog-masters/shared/components/list-filters';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { citiesOf } from '@/features/pricing/coupons/lib/own-places';
import { usePriceStores } from '@/features/pricing/shared/api/use-price-stores';
import { LineTabs } from '@/features/pricing/shared/components/line-tabs';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { NEW_SUPPLIER_PATH } from '../../shared/lib/paths';
import type { BuyingAbilities, Supplier } from '../../types';
import { useSupplierList } from '../api/use-supplier-list';
import { useSwitchOn } from '../hooks/use-switch-on';
import { SUPPLIER_TABS, suppliersUrlState } from '../lib/url-state';
import { DeleteSupplierDialog } from './delete-supplier-dialog';
import { SupplierRowMenu } from './supplier-row-menu';
import { SuppliersTable } from './suppliers-table';
import { SwitchOffDialog } from './switch-off-dialog';

const TAB_LABELS = { active: 'Active', switched_off: 'Switched off', all: 'All' };

/** INV-W2.1 (M05.10): who sells goods to us. Not the vendors, who sell to customers. */
export function SuppliersPage({ abilities }: { abilities: BuyingAbilities }) {
  const [url, setUrl] = useQueryStates(suppliersUrlState, { history: 'replace' });
  const list = useSupplierList({
    search: url.q,
    cityId: url.city,
    status: url.status === 'all' ? null : url.status,
    page: url.page,
    perPage: url.size
  });
  const cities = citiesOf(usePriceStores().data ?? []);
  const { switchOn } = useSwitchOn();
  const [asked, setAsked] = useState<{ what: 'off' | 'delete'; supplier: Supplier } | null>(null);

  const suppliers = list.data?.data ?? [];
  const counts = list.data?.meta.counts;
  const total = list.data?.meta.total ?? 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const filtered = url.q.trim() !== '' || url.city !== null;

  const pastTheEnd = loaded && suppliers.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const clear = () => void setUrl({ q: null, city: null, page: null });

  return (
    <PageContainer
      pageTitle='Suppliers'
      pageDescription='The shops, farms and companies we buy from for our own stores.'
      pageHeaderAction={abilities.canAddSuppliers ? <AddLink /> : undefined}
    >
      {content()}
      {asked?.what === 'off' && (
        <SwitchOffDialog supplier={asked.supplier} onClose={() => setAsked(null)} />
      )}
      {asked?.what === 'delete' && (
        <DeleteSupplierDialog
          supplier={asked.supplier}
          onSwitchOff={() => setAsked({ what: 'off', supplier: asked.supplier })}
          onClose={() => setAsked(null)}
        />
      )}
    </PageContainer>
  );

  function content() {
    if (list.isError && !list.data) {
      return (
        <LoadError what='the suppliers' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (loaded && !filtered && Number(counts?.all) === 0) {
      return (
        <EmptyPanel
          title='No suppliers yet'
          text='Add the shops and farms you buy from. Then you can order goods for your stores.'
        >
          {abilities.canAddSuppliers && <AddLink />}
        </EmptyPanel>
      );
    }
    return (
      <LineTabs
        label='Suppliers'
        tabs={SUPPLIER_TABS.map((value) => ({
          value,
          label: TAB_LABELS[value],
          count: counts && Number(counts[value])
        }))}
        value={url.status}
        onChange={(status) => void setUrl({ status, page: null })}
      >
        <ListFilters
          what='suppliers'
          placeholder='Search name, GSTIN, number or mobile'
          search={url.q}
          active={url.city ? 1 : 0}
          onSearch={onSearch}
          onClear={clear}
        >
          {(className) =>
            cities.length > 1 && (
              <FilterSelect
                label='City'
                value={url.city}
                options={cities.map(({ id, name }) => ({ value: id, label: name }))}
                onChange={(city) => void setUrl({ city, page: null })}
                className={className}
              />
            )
          }
        </ListFilters>
        {loaded && total === 0 ? empty() : results()}
      </LineTabs>
    );
  }

  function results() {
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <SuppliersTable
            suppliers={suppliers}
            loading={list.isPending}
            menu={(supplier) => (
              <SupplierRowMenu
                supplier={supplier}
                abilities={abilities}
                onSwitchOff={() => setAsked({ what: 'off', supplier })}
                onSwitchOn={() => void switchOn(supplier)}
                onDelete={() => setAsked({ what: 'delete', supplier })}
              />
            )}
          />
        </div>
        <ListFooter
          summary={list.isPending ? 'Loading…' : countOf(total, 'supplier')}
          total={total}
          page={url.page}
          size={url.size}
          onChange={(next) => void setUrl(next)}
        />
      </>
    );
  }

  function empty() {
    return filtered ? (
      <EmptyPanel
        title='No suppliers match'
        text='Try another name, GSTIN or mobile number, or look in All.'
      >
        <Button variant='outline' onClick={clear}>
          Clear filters
        </Button>
      </EmptyPanel>
    ) : (
      <EmptyPanel title='No suppliers here' text='Look in the other tabs. This one has none now.' />
    );
  }
}

const AddLink = () => (
  <Link href={NEW_SUPPLIER_PATH} className={cn(buttonVariants(), 'max-md:flex-1')}>
    + Add supplier
  </Link>
);
