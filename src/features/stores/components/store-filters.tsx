'use client';

import { useState } from 'react';
import {
  Button,
  Input,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@kiranamart/ui-web';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useSearchText } from '@/hooks/use-search-text';
import { STATUS_LABELS, STORE_STATUSES, STORE_TYPES, TYPE_LABELS } from '../lib/format';
import type { StoreStatus, StoreType } from '../types';

export interface StoreFilterValues {
  city: string | null;
  type: StoreType | null;
  status: StoreStatus | null;
}

interface Props {
  search: string;
  values: StoreFilterValues;
  /** Null hides the City filter: with one city there is nothing to choose. */
  cities: { id: string; name: string }[] | null;
  onSearch: (search: string) => void;
  onChange: (change: Partial<StoreFilterValues>) => void;
  onClear: () => void;
}

/** Search, city, type and status. On phones the three filters are in a bottom sheet. */
export function StoreFilters({ search, values, cities, onSearch, onChange, onClear }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [text, setText] = useSearchText(search, onSearch);
  const active = Object.values(values).filter((value) => value !== null).length;
  const filtered = search !== '' || active > 0;

  const clear = () => {
    setText('');
    onClear();
  };

  const selects = (className?: string) => (
    <>
      {cities && (
        <FilterSelect
          label='City'
          value={values.city}
          options={cityOptions(cities, values.city)}
          onChange={(city) => onChange({ city })}
          className={className}
        />
      )}
      <FilterSelect
        label='Type'
        value={values.type}
        options={STORE_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] }))}
        onChange={(type) => onChange({ type })}
        className={className}
      />
      <FilterSelect
        label='Status'
        value={values.status}
        options={STORE_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }))}
        onChange={(status) => onChange({ status })}
        className={className}
      />
    </>
  );

  return (
    <div className='flex gap-2'>
      <Input
        type='search'
        aria-label='Search stores'
        placeholder='Search store, code or pincode'
        maxLength={100}
        className='min-w-0 flex-1'
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className='hidden gap-2 md:flex'>
        {selects()}
        {filtered && (
          <Button variant='ghost' onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>
      <Button variant='outline' className='md:hidden' onClick={() => setSheetOpen(true)}>
        {active > 0 ? `Filter (${active})` : 'Filter'}
      </Button>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side='bottom' className='md:hidden'>
          <SheetHeader>
            <SheetTitle>Filter stores</SheetTitle>
          </SheetHeader>
          <div className='flex flex-col gap-3 px-4'>{selects('w-full')}</div>
          <SheetFooter className='flex-row gap-2'>
            {filtered && (
              <Button variant='ghost' onClick={clear}>
                Clear filters
              </Button>
            )}
            <Button className='flex-1' onClick={() => setSheetOpen(false)}>
              Show results
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** A link can name a city that is still loading or outside the scope: keep it selected. */
function cityOptions(cities: { id: string; name: string }[], selected: string | null) {
  const options = cities.map((city) => ({ value: city.id, label: city.name }));
  if (selected && !cities.some((city) => city.id === selected)) {
    options.push({ value: selected, label: 'Selected city' });
  }
  return options;
}

function FilterSelect<Value extends string>({
  label,
  value,
  options,
  onChange,
  className
}: {
  label: string;
  value: Value | null;
  options: { value: Value; label: string }[];
  onChange: (value: Value | null) => void;
  className?: string;
}) {
  return (
    <NativeSelect
      aria-label={label}
      className={className}
      value={value ?? ''}
      onChange={(e) =>
        onChange(options.find((option) => option.value === e.target.value)?.value ?? null)
      }
    >
      <NativeSelectOption value=''>{label}: All</NativeSelectOption>
      {options.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {label}: {option.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
