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
import { DELIVERY_LABELS, DELIVERY_MODES } from '@/features/vendor-applications/lib/labels';
import { useSearchText } from '@/hooks/use-search-text';
import { STATUS_LABELS, VENDOR_STATUSES } from '../lib/labels';
import type { DeliveryMode, VendorStatus } from '../types';

export interface VendorFilterValues {
  city: string | null;
  mode: DeliveryMode | null;
  status: VendorStatus | null;
}

/** Search, city, delivery and status. On phones the three filters are in a bottom sheet. */
export function VendorFilters({
  search,
  values,
  cities,
  onSearch,
  onChange,
  onClear
}: {
  search: string;
  values: VendorFilterValues;
  /** Null hides the City filter: with one city there is nothing to choose. */
  cities: { id: string; name: string }[] | null;
  onSearch: (search: string) => void;
  onChange: (change: Partial<VendorFilterValues>) => void;
  onClear: () => void;
}) {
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
        label='Delivery by'
        value={values.mode}
        options={DELIVERY_MODES.map((value) => ({ value, label: DELIVERY_LABELS[value] }))}
        onChange={(mode) => onChange({ mode })}
        className={className}
      />
      <FilterSelect
        label='Status'
        value={values.status}
        options={VENDOR_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }))}
        onChange={(status) => onChange({ status })}
        className={className}
      />
    </>
  );

  return (
    <div className='flex flex-wrap gap-2'>
      <Input
        type='search'
        aria-label='Search vendors'
        placeholder='Search name, number or owner mobile'
        maxLength={100}
        className='min-w-0 flex-1 md:min-w-64'
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className='hidden flex-wrap gap-2 md:flex'>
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
            <SheetTitle>Filter vendors</SheetTitle>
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
