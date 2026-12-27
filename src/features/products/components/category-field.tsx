'use client';

import { useState } from 'react';
import { useFieldContext } from '@kiranamart/ui-web';
import { SearchPicker } from '@/components/search-picker';
import type { Category } from '@/features/catalog-masters/categories/types';
import { categoryOptions, categoryPath } from '../lib/category-options';
import { FieldShell } from './field-shell';

/** Only the end of a branch: products never sit next to sub-categories. */
export function CategoryField({
  categories,
  disabled,
  onPicked
}: {
  categories: Category[];
  disabled: boolean;
  onPicked: (id: string) => void;
}) {
  const field = useFieldContext<string>();
  const [search, setSearch] = useState('');
  const options = categoryOptions(categories, search, { onlyEnds: true });
  const picked = categories.find(({ id }) => id === field.state.value);
  return (
    <FieldShell label='Category' required description='Decides what is asked below'>
      {({ id, 'aria-invalid': invalid, 'aria-describedby': describedBy }) => (
        <SearchPicker
          id={id}
          text={picked ? categoryPath(picked) : null}
          value={field.state.value || null}
          placeholder='Pick a category'
          searchPlaceholder='Search categories'
          options={options}
          search={search}
          onSearch={setSearch}
          message={options.length === 0 ? 'No category matches.' : null}
          onPick={(next) => {
            field.handleChange(next);
            onPicked(next);
          }}
          disabled={disabled}
          invalid={invalid}
          describedBy={describedBy}
          className='w-full'
        />
      )}
    </FieldShell>
  );
}
