'use client';

import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import { useEffect } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { LoadError } from '@/features/staff-users/components/load-error';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { cn } from '@/lib/utils';
import { NEW_PRICE_FILE_PATH } from '../../shared/lib/paths';
import type { PricingAbilities } from '../../types';
import { usePriceFileList } from '../api/use-price-file-list';
import { filesUrlState } from '../lib/url-state';
import { DownloadPanel } from './download-panel';
import { FilesTable } from './files-table';

/** PRC-W1.2 download, change, upload; and every file of the last 90 days. */
export function FilesPage({ abilities }: { abilities: PricingAbilities }) {
  const [url, setUrl] = useQueryStates(filesUrlState, { history: 'replace' });
  const { canSetPrices } = abilities;
  return (
    <PageContainer
      pageTitle='Change prices with a file'
      pageDescription='Many prices at once, with a CSV file.'
    >
      <div className='flex flex-col gap-6'>
        <div className={cn('grid gap-4', canSetPrices && 'md:grid-cols-2')}>
          <InfoCard title={canSetPrices ? '1. Download the prices' : 'Download the prices'}>
            <p className='text-muted-foreground mb-4 text-sm'>
              One row per pack size and store, with today&apos;s price. Change the numbers in Excel
              or Google Sheets.
            </p>
            <Button
              type='button'
              variant='outline'
              onClick={() => void setUrl({ panel: 'download' })}
            >
              Download prices
            </Button>
          </InfoCard>
          {canSetPrices && (
            <InfoCard title='2. Upload your changes'>
              <p className='text-muted-foreground mb-4 text-sm'>
                You see every change and every problem before anything is saved.
              </p>
              <Link href={NEW_PRICE_FILE_PATH} className={cn(buttonVariants())}>
                Upload a file
              </Link>
            </InfoCard>
          )}
        </div>
        {canSetPrices && <FileList page={url.page} onPage={(page) => void setUrl({ page })} />}
      </div>
      <DownloadPanel
        open={url.panel === 'download'}
        choice={url}
        onChange={(change) => void setUrl(change)}
        abilities={abilities}
        onClose={() =>
          void setUrl({ panel: null, store: null, category: null, brand: null, only: null })
        }
      />
    </PageContainer>
  );
}

function FileList({ page, onPage }: { page: number; onPage: (page: number | null) => void }) {
  const list = usePriceFileList(page);
  const files = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;
  const pastTheEnd = loaded && files.length === 0 && total > 0 && page > 1;
  useEffect(() => {
    if (pastTheEnd) onPage(null);
  }, [pastTheEnd, onPage]);

  return (
    <section aria-labelledby='files-title' className='flex flex-col gap-3'>
      <h2 id='files-title' className='text-lg font-semibold'>
        Files of the last 90 days
      </h2>
      {list.isError && !list.data ? (
        <LoadError what='the files' error={list.error} onRetry={() => void list.refetch()} />
      ) : loaded && total === 0 ? (
        <EmptyPanel
          title='No files yet'
          text='Files you upload are listed here with their result.'
        />
      ) : (
        <>
          <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
            <FilesTable files={files} loading={list.isPending} />
          </div>
          <ListFooter
            summary={list.isPending ? 'Loading…' : `${countOf(total, 'file')}, newest first`}
            total={total}
            page={page}
            size={DEFAULT_PAGE_SIZE}
            sizes={[DEFAULT_PAGE_SIZE]}
            onChange={(next) => onPage(next.page)}
          />
        </>
      )}
    </section>
  );
}
