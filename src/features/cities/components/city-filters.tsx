'use client';

import { useEffect, useState } from 'react';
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
import { CITY_STATUSES, STATUS_LABELS } from '../lib/format';
import type { CityStatus } from '../types';

interface Props {
  search: string;
  status: CityStatus | null;
  onSearch: (search: string) => void;
  onStatus: (status: CityStatus | null) => void;
  onClear: () => void;
}

/** Search (300 ms after typing stops) and status. On phones the status is in a bottom sheet. */
export function CityFilters({ search, status, onSearch, onStatus, onClear }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [text, setText] = useState(search);

  // Keep the box in step with the URL (Clear filters, back button): adjust during render.
  const [committed, setCommitted] = useState(search);
  if (committed !== search) {
    setCommitted(search);
    setText(search);
  }

  useEffect(() => {
    if (text === search) return;
    const timer = setTimeout(() => onSearch(text), 300);
    return () => clearTimeout(timer);
  }, [text, search, onSearch]);

  const clear = () => {
    setText('');
    onClear();
  };
  const filtered = search !== '' || status !== null;

  return (
    <div className='flex gap-2'>
      <Input
        type='search'
        aria-label='Search cities'
        placeholder='Search city, state or code'
        maxLength={100}
        className='min-w-0 flex-1'
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className='hidden gap-2 md:flex'>
        <StatusSelect status={status} onStatus={onStatus} />
        {filtered && (
          <Button variant='ghost' onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>
      <Button variant='outline' className='md:hidden' onClick={() => setSheetOpen(true)}>
        {status ? 'Filter (1)' : 'Filter'}
      </Button>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side='bottom' className='md:hidden'>
          <SheetHeader>
            <SheetTitle>Filter cities</SheetTitle>
          </SheetHeader>
          <div className='px-4'>
            <StatusSelect status={status} onStatus={onStatus} className='w-full' />
          </div>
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

function StatusSelect({
  status,
  onStatus,
  className
}: Pick<Props, 'status' | 'onStatus'> & { className?: string }) {
  return (
    <NativeSelect
      aria-label='Status'
      className={className}
      value={status ?? ''}
      onChange={(e) => onStatus(CITY_STATUSES.find((value) => value === e.target.value) ?? null)}
    >
      <NativeSelectOption value=''>Status: All</NativeSelectOption>
      {CITY_STATUSES.map((value) => (
        <NativeSelectOption key={value} value={value}>
          Status: {STATUS_LABELS[value]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
