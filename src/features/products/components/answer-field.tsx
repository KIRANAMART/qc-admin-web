'use client';

import { useState } from 'react';
import { Input, useFieldContext } from '@kiranamart/ui-web';
import { SearchPicker } from '@/components/search-picker';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import type { Attribute } from '@/features/catalog-masters/attributes/types';
import { NO, YES } from '../lib/answers';
import { FieldShell, type ControlProps } from './field-shell';

/** From here on a list is searched instead of scrolled (countries). */
const LONG_LIST = 12;

/** Help for the built in ones; own attributes explain themselves by their name. */
const HELP: Record<string, string> = {
  food_type: 'Green or brown mark in the shop',
  storage: 'Where the store keeps it',
  shelf_life: 'From packing to best before',
  country_of_origin: 'Shown to customers'
};

/** One question of the category: a list, a number, yes or no, or a short text. */
export function AnswerField({
  attribute,
  disabled,
  labelClassName,
  className
}: {
  attribute: Attribute;
  disabled: boolean;
  labelClassName?: string;
  className?: string;
}) {
  const { name, unit, required, built_in: builtIn, code } = attribute;
  return (
    <FieldShell
      label={unit ? `${name} in ${unit}` : name}
      required={required}
      description={builtIn ? HELP[code] : undefined}
      labelClassName={labelClassName}
      className={className}
    >
      {(control) => <Control attribute={attribute} disabled={disabled} control={control} />}
    </FieldShell>
  );
}

function Control({
  attribute,
  disabled,
  control
}: {
  attribute: Attribute;
  disabled: boolean;
  control: ControlProps;
}) {
  // Undefined until it is answered for the first time.
  const field = useFieldContext<string | undefined>();
  const [search, setSearch] = useState('');
  const value = field.state.value ?? '';
  const { type } = attribute;

  if (type === 'number' || type === 'text') {
    return (
      <Input
        {...control}
        inputMode={type === 'number' ? (attribute.built_in ? 'numeric' : 'decimal') : undefined}
        autoComplete='off'
        maxLength={60}
        value={value}
        disabled={disabled}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
      />
    );
  }

  const options =
    type === 'boolean'
      ? [
          { value: YES, label: 'Yes' },
          { value: NO, label: 'No' }
        ]
      : attribute.values.map(({ id, label }) => ({ value: id, label }));
  if (options.length > LONG_LIST) {
    const found = options.filter(({ label }) => label.toLowerCase().includes(search.toLowerCase()));
    return (
      <SearchPicker
        id={control.id}
        invalid={control['aria-invalid']}
        describedBy={control['aria-describedby']}
        text={options.find((option) => option.value === value)?.label ?? null}
        value={value || null}
        placeholder='Pick one'
        searchPlaceholder={`Search ${attribute.name.toLowerCase()}`}
        options={found}
        search={search}
        onSearch={setSearch}
        message={found.length === 0 ? 'Nothing matches.' : null}
        onPick={field.handleChange}
        disabled={disabled}
        className='w-full'
      />
    );
  }
  return (
    <NativeSelect
      {...control}
      className='w-full'
      value={value}
      disabled={disabled}
      onBlur={field.handleBlur}
      onChange={(e) => field.handleChange(e.target.value)}
    >
      <NativeSelectOption value=''>Pick one</NativeSelectOption>
      {options.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {option.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
