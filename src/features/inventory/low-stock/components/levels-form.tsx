'use client';

import { useCallback, useId, useRef, useState } from 'react';
import { Input, Label, toast } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { ListFooter } from '@/features/catalog-masters/shared/components/list-footer';
import { PanelActions } from '@/features/catalog-masters/shared/components/panel-actions';
import { usePanelGuard } from '@/features/catalog-masters/shared/hooks/use-panel-guard';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { leaveGuard } from '@/features/catalog-masters/shared/lib/leave-guard';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { LoadError } from '@/features/staff-users/components/load-error';
import { focusFirstError } from '@/features/vendor-applications/lib/focus-first-error';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { useSearchText } from '@/hooks/use-search-text';
import { ApiError } from '@/lib/api/api-error';
import { stockName } from '../../shared/lib/text';
import { useStockList } from '../../stock/api/use-stock-list';
import type { StockItem, Store } from '../../types';
import { useSetReorderLevels } from '../api/use-set-reorder-levels';
import { levelProblems, MAX_LEVELS, toLevelsBody, type TypedLevels } from '../schemas/levels';
import { LevelRow } from './level-row';

const PER_PAGE = 20;

/**
 * Products without a level, a page at a time. Not a TanStack form: the fields come and go with the pages and
 * the search, and what was typed has to stay.
 */
export function LevelsForm({ store, onClose }: { store: Store; onClose: () => void }) {
  const searchId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [typed, setTyped] = useState<TypedLevels>(new Map());
  const [checked, setChecked] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const save = useSetReorderLevels();
  const list = useStockList({
    storeId: store.id,
    status: 'no_level',
    search,
    categoryId: null,
    brandId: null,
    sort: 'name',
    page,
    perPage: PER_PAGE
  });
  const onSearch = useCallback((next: string) => {
    setSearch(next);
    setPage(1);
  }, []);
  const [text, setText] = useSearchText(search, onSearch);
  const { mayLeave } = leaveGuard(() => typed.size === 0);
  usePanelGuard(() => !save.isPending && mayLeave());

  const problems = checked ? levelProblems(typed) : {};
  const items = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  // A wrong one on another page would block Save without anybody seeing why.
  const hidden = Object.keys(problems).filter((id) => !items.some((item) => item.id === id));

  function change(item: StockItem, next: string) {
    setTyped((old) => {
      const map = new Map(old);
      if (next.trim() === '') map.delete(item.id);
      // The version of the first look counts, so a change by somebody else is noticed.
      else map.set(item.id, { item: old.get(item.id)?.item ?? item, text: next });
      return map;
    });
  }

  async function submit() {
    setProblem(null);
    setChecked(true);
    if (typed.size > MAX_LEVELS) {
      return setProblem({ message: `Save at most ${MAX_LEVELS} levels at once.` });
    }
    if (Object.keys(levelProblems(typed)).length > 0) {
      setTimeout(() => focusFirstError(formRef.current));
      return;
    }
    try {
      const { changed_products: changed } = await save.mutateAsync(toLevelsBody(store.id, typed));
      toast.success(`${countOf(changed, 'level')} saved`);
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'STOCK_LEVEL_VERSION_CONFLICT') {
        const { stock_item_ids: ids } = error.details;
        // Somebody else gave these a level, so they leave this list. The others can be saved.
        if (Array.isArray(ids)) {
          setTyped((old) => new Map([...old].filter(([id]) => !ids.includes(id))));
        }
        void list.refetch();
      }
      setProblem(toProblem(error, 'The levels were not saved. Try again.'));
    }
  }

  return (
    <form
      ref={formRef}
      noValidate
      aria-label='Set reorder levels'
      className='flex flex-1 flex-col gap-4'
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <p className='text-sm'>{storeName(store)}</p>
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      {hidden.length > 0 && (
        <AuthBanner tone='error'>
          Also check: {hidden.map((id) => stockName(typed.get(id)!.item.pack_size)).join(', ')}.
        </AuthBanner>
      )}
      <div className='flex flex-col gap-1.5'>
        <Label htmlFor={searchId}>Search</Label>
        <Input
          id={searchId}
          type='search'
          autoComplete='off'
          maxLength={60}
          placeholder='Search name, SKU or barcode'
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault();
          }}
        />
      </div>
      {results()}
      <PanelActions
        label={typed.size === 0 ? 'Save levels' : `Save ${countOf(typed.size, 'level')}`}
        savingLabel='Saving…'
        saving={save.isPending}
        disabled={save.isPending || typed.size === 0}
        readOnly={false}
        onCancel={() => mayLeave() && onClose()}
      />
    </form>
  );

  function results() {
    if (list.isError && !list.data) {
      return (
        <LoadError what='the products' error={list.error} onRetry={() => void list.refetch()} />
      );
    }
    if (!list.data) return <FormSkeleton label='Loading products' fields={4} />;
    if (total === 0) {
      return (
        <p role='status' className='text-sm'>
          {search.trim() === ''
            ? 'Every product of this store has a reorder level.'
            : 'No product without a level matches.'}
        </p>
      );
    }
    return (
      <fieldset disabled={save.isPending} className='flex min-w-0 flex-col gap-3'>
        <ul aria-label='Products without a level' className='flex flex-col gap-2'>
          {items.map((item) => (
            <LevelRow
              key={item.id}
              item={item}
              text={typed.get(item.id)?.text ?? ''}
              problem={problems[item.id]}
              onChange={(next) => change(item, next)}
            />
          ))}
        </ul>
        <ListFooter
          summary={countOf(total, 'product')}
          total={total}
          page={page}
          size={PER_PAGE}
          sizes={[PER_PAGE]}
          onChange={(next) => setPage(next.page)}
        />
      </fieldset>
    );
  }
}
