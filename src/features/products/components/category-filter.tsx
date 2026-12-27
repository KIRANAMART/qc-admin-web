'use client';

import { useState } from 'react';
import { SearchPicker } from '@/components/search-picker';
import { useCategoryList } from '@/features/catalog-masters/categories/api/use-category-list';
import { categoryOptions } from '../lib/category-options';

const ALL = '';

/** Any level can be picked; it includes everything below it. */
export function CategoryFilter({
  value,
  onChange,
  className
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  className?: string;
}) {
  const [search, setSearch] = useState('');
  const { data, isPending, isError } = useCategoryList();
  const categories = data?.data ?? [];
  const options = categoryOptions(categories, search);
  const picked = categories.find(({ id }) => id === value);
  return (
    <SearchPicker
      label='Category'
      text={`Category: ${value ? (picked?.name ?? '…') : 'All'}`}
      value={value ?? ALL}
      options={search ? options : [{ value: ALL, label: 'All categories' }, ...options]}
      search={search}
      onSearch={setSearch}
      searchPlaceholder='Search categories'
      onPick={(id) => onChange(id || null)}
      message={
        isPending
          ? 'Loading…'
          : isError
            ? "Couldn't load the categories."
            : options.length === 0
              ? 'No category matches.'
              : null
      }
      className={className}
    />
  );
}
