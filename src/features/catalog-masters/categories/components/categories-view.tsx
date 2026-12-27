'use client';

import Link from 'next/link';
import { parseAsString, useQueryStates } from 'nuqs';
import { useCallback, useMemo, useState } from 'react';
import { Button, buttonVariants, Input, toast } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import PageContainer from '@/components/layout/page-container';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { useSearchText } from '@/hooks/use-search-text';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { cn } from '@/lib/utils';
import { DeleteDialog, type DeleteTarget } from '../../shared/components/delete-dialog';
import { countOf, productsCount } from '../../shared/lib/format';
import { productsHref } from '../../shared/lib/paths';
import type { CatalogAbilities } from '../../shared/types';
import { useCategoryList } from '../api/use-category-list';
import { useDeleteCategory } from '../api/use-delete-category';
import { useReorderCategories, type NewOrder } from '../api/use-reorder-categories';
import { useUpdateCategory } from '../api/use-update-category';
import { hideText, insideText } from '../lib/format';
import { useOpenBranches } from '../lib/open-branches';
import { NEW_CATEGORY_PATH } from '../lib/paths';
import { buildTree, childrenOf, matches, searchTree } from '../lib/tree';
import { categoryToInput } from '../schemas/category';
import type { Category } from '../types';
import { CategoryOrder } from './category-order';
import { CategoryTree } from './category-tree';
import { CategoryTreeSkeleton } from './category-tree-skeleton';

const UNDO_MS = 10_000;
const urlState = { q: parseAsString.withDefault('') };

/** CAT-W1.1 category tree: search, change the order, hide, delete. */
export function CategoriesView({ abilities }: { abilities: CatalogAbilities }) {
  const [url, setUrl] = useQueryStates(urlState, { history: 'replace' });
  const list = useCategoryList();
  const reorder = useReorderCategories();
  const update = useUpdateCategory();
  const remove = useDeleteCategory();
  const branches = useOpenBranches();
  /** The arrows screen on a phone. */
  const [ordering, setOrdering] = useState(false);
  const [orderProblem, setOrderProblem] = useState<string | null>(null);
  const [toHide, setToHide] = useState<Category | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);

  const onSearch = useCallback((q: string) => void setUrl({ q: q || null }), [setUrl]);
  const [text, setText] = useSearchText(url.q, onSearch);
  const search = url.q.trim();

  const categories = useMemo(() => list.data?.data ?? [], [list.data]);
  const tree = useMemo(() => buildTree(categories), [categories]);
  const shown = search ? searchTree(tree, search) : tree;
  const noneAtAll = list.data !== undefined && categories.length === 0;

  async function saveOrder(order: NewOrder, isUndo = false): Promise<boolean> {
    const before = childrenOf(categories, order.parentId).map(({ id }) => id);
    setOrderProblem(null);
    try {
      await reorder.mutateAsync(order);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status === 401 || error.status === 403) {
        void handleApiError(error, undefined, 'mutation');
      } else {
        setOrderProblem(
          error.code === 'CATEGORY_ORDER_CONFLICT'
            ? 'Someone else changed this branch a moment ago. You now see the latest order, please try again.'
            : `${error.message} You see the saved order again.`
        );
      }
      return false;
    }
    if (isUndo) toast.success('The old order is back');
    else {
      toast.success('Order saved', {
        duration: UNDO_MS,
        action: {
          label: 'Undo',
          onClick: () => void saveOrder({ parentId: order.parentId, ids: before }, true)
        }
      });
    }
    return true;
  }

  async function switchStatus(category: Category) {
    const status = category.status === 'active' ? 'hidden' : 'active';
    try {
      await update.mutateAsync({ category, input: { ...categoryToInput(category), status } });
      toast.success(
        status === 'hidden' ? `${category.name} is hidden` : `${category.name} is active again`
      );
    } catch (error) {
      void handleApiError(error, undefined, 'mutation');
    }
    setToHide(null);
  }

  const onSwitch = (category: Category) => {
    if (category.status === 'active' && category.products > 0) setToHide(category);
    else void switchStatus(category);
  };

  const results = () => {
    if (list.isError && !list.data) {
      return <LoadError what='categories' error={list.error} onRetry={() => void list.refetch()} />;
    }
    if (list.isPending) return <CategoryTreeSkeleton />;
    if (shown.length === 0) {
      return (
        <EmptyPanel title='No categories match' text='Try another name.'>
          <Button
            variant='outline'
            onClick={() => {
              setText('');
              onSearch('');
            }}
          >
            Clear search
          </Button>
        </EmptyPanel>
      );
    }
    return (
      <>
        <CategoryTree
          nodes={shown}
          search={search}
          open={branches.open}
          onToggle={(id) => !search && branches.toggle(id)}
          abilities={abilities}
          busy={reorder.isPending}
          onOrder={(order) => void saveOrder(order)}
          onSwitch={onSwitch}
          onDelete={setToDelete}
        />
        <p className='text-muted-foreground text-sm' aria-live='polite'>
          {search
            ? `${countOf(categories.filter((c) => matches(c, search)).length, 'category', 'categories')} found`
            : `${countOf(tree.length, 'main category', 'main categories')}, ${categories.length} in all`}
        </p>
      </>
    );
  };

  return (
    <PageContainer
      pageTitle='Categories'
      pageDescription='The same tree for every city, in the order customers see it.'
      pageHeaderAction={
        abilities.canCreate && !noneAtAll ? (
          <span className={cn('contents', ordering && 'max-md:hidden')}>
            <AddCategoryLink label='+ Add category' />
          </span>
        ) : undefined
      }
    >
      {noneAtAll ? (
        <EmptyPanel
          title='No categories yet'
          text='Products need a category. Start with a main one, for example Dairy.'
        >
          {abilities.canCreate && <AddCategoryLink label='Add your first category' />}
        </EmptyPanel>
      ) : (
        <div className='flex flex-col gap-4'>
          {orderProblem && (
            <AuthBanner tone='warning'>
              <p>
                <strong>The order was not saved.</strong> {orderProblem}
              </p>
            </AuthBanner>
          )}
          {ordering && (
            <div className='md:hidden'>
              <CategoryOrder
                categories={categories}
                saving={reorder.isPending}
                onSave={saveOrder}
                onDone={() => setOrdering(false)}
              />
            </div>
          )}
          <div className={cn('flex flex-col gap-4', ordering && 'max-md:hidden')}>
            <Input
              type='search'
              aria-label='Search categories'
              placeholder='Search categories'
              maxLength={60}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            {!search && categories.length > 0 && (
              <div className='flex justify-between md:hidden'>
                <Button variant='link' className='px-0' onClick={branches.closeAll}>
                  Close all
                </Button>
                {abilities.canEdit && (
                  <Button variant='link' className='px-0' onClick={() => setOrdering(true)}>
                    Change order
                  </Button>
                )}
              </div>
            )}
            {results()}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={toHide !== null}
        title={`Hide ${toHide?.name ?? ''}?`}
        confirmLabel='Hide category'
        destructive
        saving={update.isPending}
        onConfirm={() => toHide && void switchStatus(toHide)}
        onCancel={() => setToHide(null)}
      >
        {toHide && hideText(toHide)}
      </ConfirmDialog>
      <DeleteDialog
        what='category'
        target={toDelete && deleteTarget(toDelete, abilities.canViewProducts)}
        onDelete={() => remove.mutateAsync(toDelete!.id)}
        onClose={() => setToDelete(null)}
      />
    </PageContainer>
  );
}

function deleteTarget(category: Category, canViewProducts: boolean): DeleteTarget {
  const inside = insideText(category);
  return {
    name: category.name,
    question:
      "It has no products and no sub-categories. It leaves this list and can't be brought back from the portal. The change history stays.",
    blocked: inside
      ? `It has ${inside}. Move or delete them first, or hide the category so customers don't see it.`
      : null,
    products:
      canViewProducts && category.products > 0
        ? {
            label: `View ${productsCount(category.products)}`,
            href: productsHref('category', category.id)
          }
        : null
  };
}

function AddCategoryLink({ label }: { label: string }) {
  return (
    <Link
      href={NEW_CATEGORY_PATH}
      data-mobile-full=''
      className={cn(buttonVariants(), 'max-md:w-full')}
    >
      {label}
    </Link>
  );
}
