'use client';

import { useState } from 'react';
import {
  Field,
  FieldError,
  FieldLabel,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { SearchPicker } from '@/components/search-picker';
import { useCategoryList } from '@/features/catalog-masters/categories/api/use-category-list';
import { categoryOptions, categoryPath } from '@/features/products/lib/category-options';
import type { StartInput } from '../schemas/start';
import { ChosenList } from './chosen-list';

/** Any level; everything below it is counted too. */
export function CategoriesField({ disabled }: { disabled: boolean }) {
  const field = useFieldContext<StartInput['categories']>();
  const invalid = useFieldInvalid();
  const [search, setSearch] = useState('');
  const { data, isPending, isError } = useCategoryList();
  const all = data?.data ?? [];
  const chosen = field.state.value;
  const options = categoryOptions(all, search).filter(
    ({ value }) => !chosen.some(({ id }) => id === value)
  );
  const errorId = `${field.name}-error`;
  return (
    <Field data-invalid={invalid || undefined}>
      <FieldLabel htmlFor={field.name}>
        Categories<span aria-hidden='true'> *</span>
      </FieldLabel>
      <SearchPicker
        id={field.name}
        text={null}
        value={null}
        placeholder={chosen.length === 0 ? 'Choose a category' : 'Add another category'}
        searchPlaceholder='Search categories'
        options={options}
        search={search}
        onSearch={setSearch}
        onPick={(id) => {
          const category = all.find((one) => one.id === id);
          if (category) field.handleChange([...chosen, { id, name: categoryPath(category) }]);
        }}
        message={
          isPending
            ? 'Loading…'
            : isError
              ? "Couldn't load the categories."
              : options.length === 0
                ? 'No category matches.'
                : null
        }
        invalid={invalid}
        describedBy={invalid ? errorId : undefined}
        disabled={disabled}
      />
      {invalid && <FieldError id={errorId} errors={field.state.meta.errors} />}
      <ChosenList
        label='Chosen categories'
        items={chosen}
        disabled={disabled}
        onRemove={(id) => field.handleChange(chosen.filter((one) => one.id !== id))}
      />
    </Field>
  );
}
