'use client';

import { useState, type ReactNode } from 'react';
import {
  Button,
  Input,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@kiranamart/ui-web';
import { useSearchText } from '@/hooks/use-search-text';

/** Search and the filters of one list. On phones the filters are in a bottom sheet. */
export function ListFilters({
  what,
  placeholder,
  search,
  active,
  onSearch,
  onClear,
  children
}: {
  /** brands, attributes, tax classes */
  what: string;
  placeholder: string;
  search: string;
  /** How many filters are set, shown on the phone button. */
  active: number;
  onSearch: (search: string) => void;
  onClear: () => void;
  /** The selects; on a phone they get a class for the full width. Without them it is only a search. */
  children?: (className?: string) => ReactNode;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [text, setText] = useSearchText(search, onSearch);
  const filtered = search !== '' || active > 0;

  const clearButton = filtered && (
    <Button
      variant='ghost'
      onClick={() => {
        setText('');
        onClear();
      }}
    >
      Clear filters
    </Button>
  );

  const input = (
    <Input
      type='search'
      aria-label={`Search ${what}`}
      placeholder={placeholder}
      maxLength={60}
      className='min-w-0 flex-1 md:min-w-64'
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  );
  if (!children) {
    return (
      <div className='flex flex-wrap gap-2'>
        {input}
        {clearButton}
      </div>
    );
  }

  return (
    <div className='flex flex-wrap gap-2'>
      {input}
      <div className='hidden flex-wrap gap-2 md:flex'>
        {children()}
        {clearButton}
      </div>
      <Button variant='outline' className='md:hidden' onClick={() => setSheetOpen(true)}>
        {active > 0 ? `Filter (${active})` : 'Filter'}
      </Button>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side='bottom' className='md:hidden'>
          <SheetHeader>
            <SheetTitle>Filter {what}</SheetTitle>
          </SheetHeader>
          <div className='flex flex-col gap-3 px-4'>{children('w-full')}</div>
          <SheetFooter className='flex-row gap-2'>
            {clearButton}
            <Button className='flex-1' onClick={() => setSheetOpen(false)}>
              Show results
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
