'use client';

import { useQueryStates } from 'nuqs';
import { useEffect } from 'react';
import { Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { productsCount } from '@/features/catalog-masters/shared/lib/format';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { useImportProducts } from '../api/use-import-products';
import { IMPORT_TABS, importUrlState, type ImportTab } from '../lib/url-state';
import type { ImportJob } from '../types';
import { ProblemsTable } from './problems-table';
import { ProductsOfImport } from './products-of-import';

const TAB_LABELS: Record<ImportTab, string> = {
  problems: 'Problems',
  changes: 'Changes',
  drafts: 'Drafts',
  new: 'New'
};

/** The products of the file, in tabs. Starts with the problems, when there are any. */
export function ImportResults({ job, linkProducts }: { job: ImportJob; linkProducts: boolean }) {
  const [url, setUrl] = useQueryStates(importUrlState, { history: 'replace' });
  const { counts } = job;
  const countOfTab: Record<ImportTab, number> = {
    problems: counts.left_out,
    changes: counts.changed,
    drafts: counts.drafts,
    new: counts.new
  };
  const firstFilled =
    (['problems', 'new', 'changes'] as const).find((one) => countOfTab[one] > 0) ?? 'problems';
  const tab = url.tab ?? firstFilled;

  return (
    <Tabs value={tab} onValueChange={(next) => void setUrl({ tab: next as ImportTab, page: null })}>
      {/* The padding keeps the line under the open tab inside the scroller. */}
      <div className='-mb-1 overflow-x-auto border-b pb-1'>
        <TabsList variant='line' aria-label='Products of the file'>
          {IMPORT_TABS.map((one) => (
            <TabsTrigger key={one} value={one}>
              {TAB_LABELS[one]}{' '}
              <span className='tabular-nums'>{countOfTab[one].toLocaleString('en-IN')}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={tab} className='flex flex-col gap-3 pt-3'>
        {countOfTab[tab] === 0 ? (
          <EmptyPanel title={EMPTY[tab].title} text={EMPTY[tab].text} />
        ) : (
          <TabProducts
            job={job}
            tab={tab}
            page={url.page}
            onPage={(page) => void setUrl({ page })}
            linkProducts={linkProducts}
          />
        )}
      </TabsContent>
    </Tabs>
  );
}

const EMPTY: Record<ImportTab, { title: string; text: string }> = {
  problems: { title: 'No problems', text: 'Every row of this file can be used.' },
  changes: { title: 'No changes', text: 'No product of the catalog changes with this file.' },
  drafts: { title: 'No drafts', text: 'No product comes in as a draft because of a gap.' },
  new: { title: 'No new products', text: 'This file adds no products to the catalog.' }
};

function TabProducts({
  job,
  tab,
  page,
  onPage,
  linkProducts
}: {
  job: ImportJob;
  tab: ImportTab;
  page: number;
  onPage: (page: number | null) => void;
  linkProducts: boolean;
}) {
  const query = useImportProducts(job, tab, page);
  const products = query.data?.data ?? [];
  const total = query.data?.meta.total ?? 0;
  const pastTheEnd = !query.isPlaceholderData && page > 1 && total > 0 && products.length === 0;
  useEffect(() => {
    if (pastTheEnd) onPage(null);
  }, [pastTheEnd, onPage]);

  if (query.isError && !query.data) {
    return (
      <LoadError what='the products' error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  if (!query.data) return <Skeleton role='status' aria-label='Loading products' className='h-64' />;
  return (
    <>
      <div className={cn('transition-opacity', query.isPlaceholderData && 'opacity-60')}>
        {tab === 'problems' ? (
          <ProblemsTable products={products} />
        ) : (
          <ProductsOfImport products={products} tab={tab} linkProducts={linkProducts} />
        )}
      </div>
      <ListFooter
        summary={productsCount(total)}
        total={total}
        page={page}
        size={DEFAULT_PAGE_SIZE}
        sizes={[DEFAULT_PAGE_SIZE]}
        onChange={(next) => onPage(next.page)}
      />
    </>
  );
}
