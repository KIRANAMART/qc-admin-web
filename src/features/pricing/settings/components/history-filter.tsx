'use client';

import { useState } from 'react';
import { SearchPicker, type PickerOption } from '@/components/search-picker';

const EVERYTHING = '';

/** Above the changes: all of them, or those of one place, city or vendor. */
export function HistoryFilter({
  label,
  all,
  options,
  value,
  onChange
}: {
  label: string;
  /** What the first choice is called. */
  all: string;
  options: PickerOption[];
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  const shown = [{ value: EVERYTHING, label: all }, ...options].filter((one) =>
    one.label.toLowerCase().includes(words)
  );
  return (
    <SearchPicker
      label={label}
      text={options.find((one) => one.value === value)?.label ?? all}
      value={value ?? EVERYTHING}
      options={shown}
      search={search}
      onSearch={setSearch}
      message={shown.length === 0 ? 'Nothing matches.' : null}
      onPick={(next) => onChange(next === EVERYTHING ? null : next)}
      className='w-full'
    />
  );
}
