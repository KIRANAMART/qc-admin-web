'use client';

import { useQueryStates } from 'nuqs';
import { useState } from 'react';
import { Button, toast } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { LineTabs } from '@/features/pricing/shared/components/line-tabs';
import { LoadError } from '@/features/staff-users/components/load-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import type { CountLine, InventoryAbilities, StockCount } from '../../types';
import { useApproveCount } from '../api/use-approve-count';
import { useCountLines } from '../api/use-count-lines';
import { allMarks, blockedLines, type Marks } from '../lib/review';
import { LINES_PER_PAGE, reviewUrlState } from '../lib/url-state';
import { ApproveCountDialog } from './approve-count-dialog';
import { RejectCountPanel } from './reject-count-panel';
import { ResultBanner } from './result-banner';
import { ReviewTable } from './review-table';
import { ReviewTiles } from './review-tiles';

const NO_MARKS: Marks = new Map();

/** INV-W1.3 the review of a count, and later its result. The expected numbers are shown only here. */
export function ReviewView({
  count,
  abilities,
  onReload
}: {
  count: StockCount;
  abilities: InventoryAbilities;
  onReload: () => void;
}) {
  const [url, setUrl] = useQueryStates(reviewUrlState, { history: 'replace' });
  const [ticked, setTicked] = useState<Marks>(NO_MARKS);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [dialog, setDialog] = useState<'approve' | 'reject' | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [outdated, setOutdated] = useState<string | null>(null);
  const approve = useApproveCount(count.id);

  const { differences } = count;
  const toReview = count.status === 'to_review' && outdated === null;
  const own = count.counted_by_you && !abilities.isSuperAdmin;
  const mayDecide = toReview && abilities.canApproveCounts && !own;
  const show = url.show ?? 'differences';
  const list = useCountLines({
    countId: count.id,
    show,
    search: '',
    page: url.page,
    perPage: LINES_PER_PAGE
  });
  const lines = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  const loaded = list.data !== undefined && !list.isPlaceholderData;

  if (!differences) return <ResultBanner count={count} />;
  const marks = mayDecide ? allMarks(ticked, lines) : NO_MARKS;
  const left = differences.products - marks.size;
  const inTheWay = lines.filter(({ is_blocked: is }) => is);

  function mark(line: CountLine, again: boolean) {
    setTicked((old) => {
      const next = new Map(old);
      if (again) next.set(line.id, line);
      else next.delete(line.id);
      return next;
    });
  }

  /** What the page itself can explain; anything else is shown as a problem. */
  function explained(error: unknown): boolean {
    if (!(error instanceof ApiError)) return false;
    if (['COUNT_ALREADY_DECIDED', 'COUNT_NOT_COUNTING'].includes(error.code)) {
      setDialog(null);
      setOutdated(error.message);
      return true;
    }
    return false;
  }

  function send() {
    setProblem(null);
    setBlocked([]);
    approve.mutate([...marks.keys()], {
      onSuccess: ({ counted_again_in: again, number }) => {
        setDialog(null);
        const changed =
          left > 0 ? `${countOf(left, 'product')} changed.` : `${number} is finished.`;
        toast.success(again ? `${changed} ${again.number} started for ${marks.size}` : changed);
      },
      onError: (error) => {
        setDialog(null);
        if (explained(error)) return;
        const lines = error instanceof ApiError ? blockedLines(error.details) : [];
        if (lines.length > 0) {
          // They join those to count again, so the next try can go through.
          setTicked((old) => new Map([...lines.map(({ id }) => [id, null] as const), ...old]));
          setBlocked(lines.map(({ text }) => text));
          void list.refetch();
          return;
        }
        setProblem(
          toProblem(error, 'Your decision was not saved. No stock was changed. Try again.')
        );
      }
    });
  }

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <ResultBanner count={count} />
      {outdated && (
        <AuthBanner tone='warning'>
          <p>
            <strong>{outdated}</strong>{' '}
            <button type='button' className='font-medium underline' onClick={onReload}>
              Load the result
            </button>
          </p>
        </AuthBanner>
      )}
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      {toReview && count.counted_by_you && abilities.canApproveCounts && (
        <AuthBanner tone='info'>
          <p>
            <strong>You counted here.</strong>{' '}
            {abilities.isSuperAdmin
              ? 'As a super admin you may approve it yourself. The audit log says so.'
              : 'Somebody else has to approve this count, for example a city head or an admin.'}
          </p>
        </AuthBanner>
      )}
      {toReview && !abilities.canApproveCounts && (
        <AuthBanner tone='info'>
          <p>
            <strong>Somebody else has to approve this count:</strong> a city head or an admin.
          </p>
        </AuthBanner>
      )}
      {toReview && (blocked.length > 0 || inTheWay.length > 0) && (
        <AuthBanner tone='warning'>
          <p>
            <strong>
              {blocked.length > 0
                ? blocked.join(' ')
                : `${countOf(inTheWay.length, 'product')} on this page ${inTheWay.length === 1 ? 'has' : 'have'} fewer pieces on the shelf than the open orders need.`}
            </strong>{' '}
            Tell the store to pack or correct these orders first.
          </p>
        </AuthBanner>
      )}
      <ReviewTiles count={count} differences={differences} />
      <LineTabs
        label='Counted products'
        tabs={[
          { value: 'differences', label: 'Differences', count: differences.products },
          {
            value: 'as_expected',
            label: 'As expected',
            count: count.counted - differences.products
          }
        ]}
        value={show}
        onChange={(tab) => void setUrl({ show: tab === 'as_expected' ? tab : null, page: null })}
      >
        {results()}
      </LineTabs>
      {mayDecide && (
        <div
          role='region'
          aria-label='Decision'
          className='bg-muted sticky bottom-0 mt-auto flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between'
        >
          <p className='text-sm' aria-live='polite'>
            <strong>
              {left === 0
                ? 'No stock changes.'
                : `${countOf(left, 'difference')} ${left === 1 ? 'changes' : 'change'} the stock.`}
            </strong>{' '}
            {marks.size > 0 &&
              `${marks.size.toLocaleString('en-IN')} ${marks.size === 1 ? 'is' : 'are'} counted again.`}
          </p>
          <div className='flex gap-2'>
            <Button
              type='button'
              variant='outline'
              className='h-11 flex-1'
              onClick={() => setDialog('reject')}
            >
              Reject count…
            </Button>
            <Button
              type='button'
              className='h-11 flex-1'
              disabled={!loaded}
              onClick={() => setDialog('approve')}
            >
              {left === 0
                ? `Count ${marks.size.toLocaleString('en-IN')} again`
                : `Approve ${left.toLocaleString('en-IN')}`}
            </Button>
          </div>
        </div>
      )}
      {dialog === 'approve' && (
        <ApproveCountDialog
          count={count}
          differences={differences}
          marks={marks}
          saving={approve.isPending}
          onApprove={send}
          onCancel={() => setDialog(null)}
        />
      )}
      <RejectCountPanel
        count={count}
        open={dialog === 'reject'}
        onDone={() => {
          setDialog(null);
          toast.success(`${count.number} is rejected`);
        }}
        onError={explained}
        onClose={() => setDialog(null)}
      />
    </div>
  );

  function results() {
    if (list.isError && !list.data) {
      return (
        <LoadError what='the products' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (loaded && total === 0) {
      return show === 'differences' ? (
        <EmptyPanel title='No differences' text='Everything was as expected.' />
      ) : (
        <EmptyPanel
          title='Nothing was as expected'
          text='Every counted product has another number than the system.'
        />
      );
    }
    return (
      <>
        <div className={cn('transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <ReviewTable
            lines={lines}
            loading={!list.data}
            marks={marks}
            onMark={mayDecide ? mark : undefined}
            countedAgainIn={count.counted_again_in?.number ?? null}
            applied={count.status === 'finished'}
          />
        </div>
        <ListFooter
          summary={countOf(total, 'product')}
          total={total}
          page={url.page}
          size={LINES_PER_PAGE}
          sizes={[LINES_PER_PAGE]}
          defaultSize={LINES_PER_PAGE}
          onChange={({ page }) => void setUrl({ page })}
        />
      </>
    );
  }
}
