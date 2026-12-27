'use client';

import { useState } from 'react';
import PageContainer from '@/components/layout/page-container';
import { LoadError } from '@/features/staff-users/components/load-error';
import { ApiError } from '@/lib/api/api-error';
import { FormSkeleton } from '../../shared/components/form-skeleton';
import { useCategory } from '../api/use-category';
import { useCategoryList } from '../api/use-category-list';
import { BackToCategories } from './back-to-categories';
import { CategoryForm } from './category-form';

/** Loads the category and the tree, then shows the shared form in edit mode. */
export function CategoryEdit({ id, canViewHistory }: { id: string; canViewHistory: boolean }) {
  const query = useCategory(id);
  const list = useCategoryList();
  // The form keeps the values it started with; a new key starts it again after a reload.
  const [reloads, setReloads] = useState(0);
  const reload = async () => {
    const [{ isSuccess }] = await Promise.all([query.refetch(), list.refetch()]);
    if (isSuccess) setReloads((n) => n + 1);
  };

  if (query.isError && query.error instanceof ApiError && query.error.status === 404) {
    return (
      <PageContainer
        pageTitle='Category not found'
        pageDescription='This link may be wrong, or someone deleted the category.'
      >
        <div>
          <BackToCategories />
        </div>
      </PageContainer>
    );
  }
  if (query.data && list.data) {
    return (
      <PageContainer
        pageTitle={`Edit ${query.data.name}`}
        pageDescription={
          query.data.parent_id === null ? 'Main category' : query.data.path.join(' / ')
        }
      >
        <CategoryForm
          key={reloads}
          categories={list.data.data}
          category={query.data}
          canEdit
          canViewHistory={canViewHistory}
          onReload={() => void reload()}
        />
      </PageContainer>
    );
  }
  const failed = query.isError || (list.isError && !list.data);
  return (
    <PageContainer pageTitle='Edit category' pageDescription='Name, place, status and image.'>
      {failed ? (
        <div className='flex flex-col items-start gap-3'>
          <LoadError
            what='this category'
            error={query.error ?? list.error}
            onRetry={() => void reload()}
          />
          <BackToCategories />
        </div>
      ) : (
        <FormSkeleton label='Loading category' className='max-w-5xl md:grid-cols-2' />
      )}
    </PageContainer>
  );
}
