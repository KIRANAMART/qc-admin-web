'use client';

import { useQueryStates } from 'nuqs';
import { useEffect } from 'react';
import { Skeleton } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { DEFAULT_PAGE_SIZE } from '@/features/catalog-masters/shared/lib/paging';
import { LoadError } from '@/features/staff-users/components/load-error';
import { cn } from '@/lib/utils';
import { LineTabs } from '../../shared/components/line-tabs';
import type { PriceFile } from '../../types';
import { usePriceFileRows } from '../api/use-price-file-rows';
import { countsOf, hasStarted } from '../lib/file-state';
import { FILE_TABS, fileUrlState, type FileTab } from '../lib/url-state';
import { ChangeRows, ProblemRows } from './rows-tables';

const LABELS: Record<FileTab, string> = {
  problems: 'Problems',
  look_again: 'Look again',
  changes: 'All changes'
};

const EMPTY: Record<FileTab, { title: string; text: string }> = {
  problems: { title: 'No problems', text: 'Every row of this file can be used.' },
  look_again: {
    title: 'Nothing unusual',
    text: "No price is below the buying cost or far from today's price."
  },
  changes: { title: 'No changes', text: 'No price changes with this file.' }
};

/** The rows of the file, in tabs. Starts with the problems, when there are any. */
export function FileResults({ file }: { file: PriceFile }) {
  const [url, setUrl] = useQueryStates(fileUrlState, { history: 'replace' });
  const counts = countsOf(file);
  const countOfTab: Record<FileTab, number> = {
    problems: counts.left_out,
    look_again: counts.look_again,
    // Also those that are saved by now.
    changes: counts.change + counts.saved
  };
  // Nothing is left to look at once it is saved.
  const tabs = FILE_TABS.filter((one) => one !== 'look_again' || !hasStarted(file));
  const tab =
    url.tab && tabs.includes(url.tab) ? url.tab : counts.left_out > 0 ? 'problems' : 'changes';
  return (
    <LineTabs
      label='Rows of the file'
      tabs={tabs.map((value) => ({ value, label: LABELS[value], count: countOfTab[value] }))}
      value={tab}
      onChange={(next) => void setUrl({ tab: next, page: null })}
    >
      {countOfTab[tab] === 0 ? (
        <EmptyPanel {...EMPTY[tab]} />
      ) : (
        <TabRows file={file} tab={tab} page={url.page} onPage={(page) => void setUrl({ page })} />
      )}
    </LineTabs>
  );
}

function TabRows({
  file,
  tab,
  page,
  onPage
}: {
  file: PriceFile;
  tab: FileTab;
  page: number;
  onPage: (page: number | null) => void;
}) {
  const query = usePriceFileRows(file, tab, page);
  const rows = query.data?.data ?? [];
  const total = query.data?.meta.total ?? 0;
  const pastTheEnd = !query.isPlaceholderData && page > 1 && total > 0 && rows.length === 0;
  useEffect(() => {
    if (pastTheEnd) onPage(null);
  }, [pastTheEnd, onPage]);

  if (query.isError && !query.data) {
    return <LoadError what='the rows' error={query.error} onRetry={() => void query.refetch()} />;
  }
  if (!query.data) return <Skeleton role='status' aria-label='Loading rows' className='h-64' />;
  return (
    <>
      <div className={cn('transition-opacity', query.isPlaceholderData && 'opacity-60')}>
        {tab === 'problems' ? (
          <ProblemRows rows={rows} />
        ) : (
          <ChangeRows rows={rows} label={LABELS[tab]} />
        )}
      </div>
      <ListFooter
        summary={tab === 'problems' ? countOf(total, 'problem') : countOf(total, 'price')}
        total={total}
        page={page}
        size={DEFAULT_PAGE_SIZE}
        sizes={[DEFAULT_PAGE_SIZE]}
        onChange={(next) => onPage(next.page)}
      />
    </>
  );
}
