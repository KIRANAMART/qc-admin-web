'use client';

import { useState } from 'react';
import { useFieldContext } from '@kiranamart/ui-web';
import { SearchPicker } from '@/components/search-picker';
import { useCategoryList } from '@/features/catalog-masters/categories/api/use-category-list';
import { FieldShell } from '@/features/products/components/field-shell';
import { useBrandSearch } from '@/features/products/hooks/use-brand-search';
import { categoryOptions, categoryPath } from '@/features/products/lib/category-options';

/** Any level can be picked: a rule counts for everything below it. */
export function RuleCategoryField({
  disabled,
  savedName,
  taken = []
}: {
  disabled: boolean;
  savedName?: string | null;
  /** Ids that can't be picked, because they have one already. */
  taken?: string[];
}) {
  const field = useFieldContext<string>();
  const [search, setSearch] = useState('');
  const { data, isPending, isError } = useCategoryList();
  const categories = data?.data ?? [];
  const options = categoryOptions(categories, search).map((one) =>
    taken.includes(one.value) ? { ...one, hint: 'Has a limit already', disabled: true } : one
  );
  const { value } = field.state;
  const picked = categories.find(({ id }) => id === value);
  return (
    <FieldShell label='Category' required description='With everything below it'>
      {({ id, 'aria-invalid': invalid, 'aria-describedby': describedBy }) => (
        <SearchPicker
          id={id}
          text={picked ? categoryPath(picked) : value ? (savedName ?? '…') : null}
          value={value || null}
          placeholder='Pick a category'
          searchPlaceholder='Search categories'
          options={options}
          search={search}
          onSearch={setSearch}
          message={
            isPending
              ? 'Loading…'
              : isError
                ? "Couldn't load the categories."
                : options.length === 0
                  ? 'No category matches.'
                  : null
          }
          onPick={field.handleChange}
          disabled={disabled}
          invalid={invalid}
          describedBy={describedBy}
          className='w-full'
        />
      )}
    </FieldShell>
  );
}

export function RuleBrandField({ disabled }: { disabled: boolean }) {
  const field = useFieldContext<{ id: string; name: string } | null>();
  const { brands, search, onSearch, options, message, noneFound, more } = useBrandSearch();
  const { value } = field.state;
  return (
    <FieldShell label='Brand' required description='Goes before the rule of a category'>
      {({ id, 'aria-invalid': invalid, 'aria-describedby': describedBy }) => (
        <SearchPicker
          id={id}
          text={value?.name ?? null}
          value={value?.id ?? null}
          placeholder='Pick a brand'
          searchPlaceholder='Search brands'
          options={options}
          search={search}
          onSearch={onSearch}
          message={message ?? (noneFound ? 'No brand matches.' : null)}
          more={more}
          onPick={(picked) => {
            const brand = brands.find((one) => one.id === picked);
            if (brand) field.handleChange({ id: brand.id, name: brand.name });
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
