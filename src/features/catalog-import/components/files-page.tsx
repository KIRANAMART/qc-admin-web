'use client';

import { useQueryStates } from 'nuqs';
import { useEffect } from 'react';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { useFileList } from '../api/use-file-list';
import { filesUrlState } from '../lib/url-state';
import type { ImportAbilities } from '../types';
import { ExportPanel } from './export-panel';
import { FileCards } from './file-cards';
import { FilesTable } from './files-table';
import { StartCards } from './start-cards';

/** CAT-W3.4 import and export: where both start, and every file of the last 90 days. */
export function FilesPage({ abilities }: { abilities: ImportAbilities }) {
  const [url, setUrl] = useQueryStates(filesUrlState, { history: 'replace' });
  const list = useFileList(url.page);
  const files = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;

  const pastTheEnd = loaded && files.length === 0 && total > 0 && url.page > 1;
  useEffect(() => {
    if (pastTheEnd) void setUrl({ page: null });
  }, [pastTheEnd, setUrl]);

  return (
    <PageContainer
      pageTitle='Import and export'
      pageDescription='Many products at once, with a CSV file.'
    >
      <div className='flex flex-col gap-6'>
        <StartCards
          canImport={abilities.canImport}
          onExport={() => void setUrl({ panel: 'export' })}
        />
        <section aria-labelledby='files-title' className='flex flex-col gap-3'>
          <h2 id='files-title' className='text-lg font-semibold'>
            Files of the last 90 days
          </h2>
          {list.isError && !list.data ? (
            <LoadError what='the files' error={list.error} onRetry={() => void list.refetch()} />
          ) : loaded && total === 0 ? (
            <EmptyPanel
              title='No files yet'
              text='Imports and exports of the last 90 days show up here.'
            />
          ) : (
            <>
              <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
                <div className='hidden md:block'>
                  <FilesTable
                    files={files}
                    loading={list.isPending}
                    canImport={abilities.canImport}
                  />
                </div>
                <div className='md:hidden'>
                  <FileCards
                    files={files}
                    loading={list.isPending}
                    canImport={abilities.canImport}
                  />
                </div>
              </div>
              <ListFooter
                summary={list.isPending ? 'Loading…' : `${countOf(total, 'file')}, newest first`}
                total={total}
                page={url.page}
                size={DEFAULT_PAGE_SIZE}
                sizes={[DEFAULT_PAGE_SIZE]}
                onChange={({ page }) => void setUrl({ page })}
              />
            </>
          )}
        </section>
      </div>
      <ExportPanel
        open={url.panel === 'export'}
        filters={url}
        onFilter={(change) => void setUrl(change)}
        abilities={abilities}
        onClose={() => void setUrl({ panel: null, category: null, brand: null, status: null })}
      />
    </PageContainer>
  );
}
