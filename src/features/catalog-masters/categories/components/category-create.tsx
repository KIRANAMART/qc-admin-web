'use client';

import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { FormSkeleton } from '../../shared/components/form-skeleton';
import { useCategoryList } from '../api/use-category-list';
import { BackToCategories } from './back-to-categories';
import { CategoryForm } from './category-form';

/** Loads the tree for the parent list, then shows the shared form in add mode. */
export function CategoryCreate({ parentId, canEdit }: { parentId?: string; canEdit: boolean }) {
  const list = useCategoryList();
  return (
    <PageContainer
      pageTitle='Add category'
      pageDescription='It goes last in its place in the tree.'
    >
      {list.data ? (
        <CategoryForm categories={list.data.data} parentId={parentId} canEdit={canEdit} />
      ) : list.isError ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError what='the categories' error={list.error} onRetry={() => void list.refetch()} />
          <BackToCategories />
        </div>
      ) : (
        <FormSkeleton label='Loading categories' className='max-w-5xl md:grid-cols-2' />
      )}
    </PageContainer>
  );
}
