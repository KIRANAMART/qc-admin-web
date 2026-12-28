'use client';

import { useRouter } from 'next/navigation';
import { useQueryStates } from 'nuqs';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Input, toast } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { SkeletonCards } from '@/features/catalog-masters/shared/components/list-skeletons';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { LoadError } from '@/features/staff-users/components/load-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { useSearchText } from '@/hooks/use-search-text';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { countsHref } from '../../shared/lib/paths';
import type { InventoryAbilities, StockCount } from '../../types';
import { useCancelCount } from '../api/use-cancel-count';
import { useCountLines } from '../api/use-count-lines';
import { useFinishCount } from '../api/use-finish-count';
import { useCounting } from '../hooks/use-counting';
import { looksLikeBarcode, saveState } from '../lib/save-state';
import { countingUrlState, LINES_PER_PAGE } from '../lib/url-state';
import { CancelCountDialog } from './cancel-count-dialog';
import { countFieldId } from './count-line-row';
import { CountLines } from './count-lines';
import { CountProgress } from './count-progress';
import { FinishCountDialog } from './finish-count-dialog';
import { NotInCount } from './not-in-count';

/** INV-W1.3 counting, made for a phone in the aisle. Nobody sees here how many there should be. */
export function CountingView({
  count,
  userId,
  abilities,
  onChanged
}: {
  count: StockCount;
  userId: string;
  abilities: InventoryAbilities;
  /** Load the count again: somebody else finished or cancelled it. */
  onChanged: () => void;
}) {
  const router = useRouter();
  const readOnly = !abilities.canCount;
  const [url, setUrl] = useQueryStates(countingUrlState, { history: 'replace' });
  const [dialog, setDialog] = useState<'finish' | 'cancel' | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const finish = useFinishCount(count.id);
  const cancel = useCancelCount(count.id);
  const counting = useCounting({ countId: count.id, userId, onClosed: onChanged });

  const search = url.q.trim();
  // A search looks at the whole count, also at what is counted already.
  const onlyLeft = url.show === 'left' && search === '';
  const list = useCountLines({
    countId: count.id,
    show: onlyLeft ? 'left' : null,
    search,
    page: onlyLeft ? 1 : url.page,
    perPage: LINES_PER_PAGE
  });
  const lines = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null, page: null }), [setUrl]);
  const [text, setText] = useSearchText(url.q, onSearch);
  const toSearch = useCallback(() => {
    searchRef.current?.focus();
    searchRef.current?.select();
  }, []);

  // A scanner types the barcode and Enter: with one match its field is next.
  const scanned = useRef<string | null>(null);
  const [only] = lines;
  const match = loaded && lines.length === 1 ? only?.id : undefined;
  useEffect(() => {
    if (match === undefined || scanned.current !== search) return;
    scanned.current = null;
    document.getElementById(countFieldId(match))?.focus();
  }, [match, search]);
  function onScan() {
    const wanted = text.trim();
    // The same product once more: nothing is loaded, so the effect above stays quiet.
    if (match !== undefined && wanted === search) {
      return document.getElementById(countFieldId(match))?.focus();
    }
    scanned.current = wanted || null;
    onSearch(text);
  }

  const left = Math.max(0, count.products - count.counted);
  const { waiting, wrong, saving } = counting;
  const busy = finish.isPending || cancel.isPending;
  const mayFinish = count.counted > 0 && waiting === 0 && wrong === 0 && !saving && !busy;

  // Both end this view as soon as the count is loaded again, so callbacks of `mutate` could get lost.
  async function send(leaveUncounted: boolean) {
    setProblem(null);
    try {
      const { status, number } = await finish.mutateAsync(leaveUncounted);
      leave(
        status === 'finished'
          ? `${number} is finished, everything was as expected`
          : `${number} is waiting for a review`
      );
    } catch (error) {
      // Somebody else counts too, so the numbers on this page can be old.
      if (error instanceof ApiError && error.code === 'COUNT_NOT_COMPLETE') {
        setDialog('finish');
        return onChanged();
      }
      failed(error, 'The count was not finished. Try again.');
    }
  }

  async function throwAway() {
    setProblem(null);
    try {
      await cancel.mutateAsync();
      leave(`${count.number} is cancelled`);
    } catch (error) {
      failed(error, 'The count was not cancelled. Try again.');
    }
  }

  function leave(text: string) {
    toast.success(text);
    router.push(countsHref({ store: count.store.code }));
  }

  function failed(error: unknown, text: string) {
    setDialog(null);
    setProblem(toProblem(error, text));
    if (error instanceof ApiError && error.code === 'COUNT_NOT_COUNTING') onChanged();
  }

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <CountProgress
        counted={count.counted}
        products={count.products}
        state={saveState(counting)}
      />
      {waiting > 0 && (
        <AuthBanner tone='warning'>
          <p>
            <strong>No connection.</strong> Go on counting. {countOf(waiting, 'number')}{' '}
            {waiting === 1 ? 'is' : 'are'} kept on this device and sent later.
          </p>
        </AuthBanner>
      )}
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      <form
        role='search'
        className='flex flex-col gap-2 sm:flex-row'
        onSubmit={(e) => {
          e.preventDefault();
          onScan();
        }}
      >
        <Input
          ref={searchRef}
          type='search'
          aria-label='Search name or scan a barcode'
          placeholder='Search name or scan a barcode'
          autoComplete='off'
          enterKeyHint='search'
          maxLength={60}
          className='h-11 text-base sm:flex-1 md:text-base'
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {(left > 0 || url.show) && (
          <Button
            type='button'
            variant='outline'
            className='h-11'
            onClick={() => {
              setText('');
              void setUrl({ show: url.show ? null : 'left', q: null, page: null });
            }}
          >
            {url.show
              ? `Show all ${count.products.toLocaleString('en-IN')}`
              : `Show only the ${left.toLocaleString('en-IN')} left`}
          </Button>
        )}
      </form>
      {results()}
      {!readOnly && (
        <div className='bg-background sticky bottom-0 mt-auto flex flex-col gap-3 border-t py-3 sm:flex-row sm:items-center sm:justify-between'>
          <p className='text-muted-foreground text-sm'>
            Empty means not counted yet. Type <strong>0</strong> if there is nothing on the shelf.
          </p>
          <div className='flex gap-2'>
            <Button
              type='button'
              variant='outline'
              className='h-11 flex-1'
              disabled={busy}
              onClick={() => setDialog('cancel')}
            >
              Cancel count
            </Button>
            <Button
              type='button'
              className='h-11 flex-1'
              disabled={!mayFinish}
              loading={finish.isPending && dialog === null}
              onClick={() => (left > 0 ? setDialog('finish') : void send(false))}
            >
              Finish counting
            </Button>
          </div>
        </div>
      )}
      {dialog === 'finish' && (
        <FinishCountDialog
          count={count}
          saving={finish.isPending}
          onFinish={() => void send(true)}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'cancel' && (
        <CancelCountDialog
          counted={count.counted}
          saving={cancel.isPending}
          onCancel={() => setDialog(null)}
          onConfirm={() => void throwAway()}
        />
      )}
    </div>
  );

  function results() {
    if (list.isError && !list.data) {
      return (
        <LoadError what='the products' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (!list.data) return <SkeletonCards label='Loading products' />;
    if (loaded && total === 0) return nothing();
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <CountLines lines={lines} counting={counting} readOnly={readOnly} onNext={toSearch} />
        </div>
        {onlyLeft ? (
          total > lines.length && (
            // Pages would skip products here: each counted one moves the others forward.
            <Button
              type='button'
              variant='outline'
              loading={list.isFetching}
              onClick={() => void list.refetch().then(() => searchRef.current?.scrollIntoView())}
            >
              Show the next ones
            </Button>
          )
        ) : (
          <ListFooter
            summary={countOf(total, 'product')}
            total={total}
            page={url.page}
            size={LINES_PER_PAGE}
            sizes={[LINES_PER_PAGE]}
            defaultSize={LINES_PER_PAGE}
            onChange={({ page }) => void setUrl({ page })}
          />
        )}
      </>
    );
  }

  function nothing() {
    if (looksLikeBarcode(search)) {
      return (
        <NotInCount
          key={search}
          countId={count.id}
          barcode={search}
          readOnly={readOnly}
          onAdded={() => {
            scanned.current = search;
          }}
        />
      );
    }
    return search === '' ? (
      <EmptyPanel
        title='Everything is counted'
        text='Finish the count. If something differs, somebody checks it before the stock changes.'
      />
    ) : (
      <EmptyPanel title='No products match' text='Try another name or scan the barcode.' />
    );
  }
}
