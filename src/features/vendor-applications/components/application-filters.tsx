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
import { FilterSelect } from '@/components/filter-select';
import { useSearchText } from '@/hooks/use-search-text';
import { DELIVERY_LABELS, DELIVERY_MODES } from '../lib/labels';
import type { DeliveryMode } from '../types';

export interface ApplicationFilterValues {
  city: string | null;
  mode: DeliveryMode | null;
}

interface Props {
  search: string;
  values: ApplicationFilterValues;
  /** Null hides the City filter: a city head has only one. */
  cities: { id: string; name: string }[] | null;
  onSearch: (search: string) => void;
  onChange: (change: Partial<ApplicationFilterValues>) => void;
  onClear: () => void;
}

/** Search, city and who delivers. On phones the filters are in a bottom sheet. */
export function ApplicationFilters({ search, values, cities, onSearch, onChange, onClear }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [text, setText] = useSearchText(search, onSearch);
  const active = Object.values(values).filter((value) => value !== null).length;
  const filtered = search !== '' || active > 0;

  const clear = () => {
    setText('');
    onClear();
  };

  const cityOptions = (cities ?? []).map((city) => ({ value: city.id, label: city.name }));
  // A link can name a city that is still loading: keep it selected.
  if (values.city && !cityOptions.some((option) => option.value === values.city)) {
    cityOptions.push({ value: values.city, label: 'Selected city' });
  }

  const selects = (className?: string) => (
    <>
      {cities && (
        <FilterSelect
          label='City'
          value={values.city}
          options={cityOptions}
          onChange={(city) => onChange({ city })}
          className={className}
        />
      )}
      <FilterSelect
        label='Delivery by'
        value={values.mode}
        options={DELIVERY_MODES.map((value) => ({ value, label: DELIVERY_LABELS[value] }))}
        onChange={(mode) => onChange({ mode })}
        className={className}
      />
    </>
  );

  return (
    <div className='flex gap-2'>
      <Input
        type='search'
        aria-label='Search applications'
        placeholder='Search business, number or owner mobile'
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
            <SheetTitle>Filter applications</SheetTitle>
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
