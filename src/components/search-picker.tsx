'use client';

import { useId, useState, type ReactNode } from 'react';
import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export interface PickerOption {
  value: string;
  label: string;
  /** A quiet second line. */
  hint?: string;
  disabled?: boolean;
}

/**
 * Picks one of many: a button that opens a search box with the matches. The caller searches (in a
 * list it has, or on the server), so it also works for thousands of brands.
 */
export function SearchPicker({
  id,
  label,
  text,
  value,
  options,
  search,
  onSearch,
  onPick,
  placeholder,
  searchPlaceholder = 'Search…',
  message,
  more,
  action,
  disabled = false,
  invalid = false,
  describedBy,
  className
}: {
  id?: string;
  /** For screen readers; a field has its label above it and links it with `id`. */
  label?: string;
  /** What the button shows; empty shows the placeholder. */
  text: string | null;
  value: string | null;
  options: PickerOption[];
  search: string;
  onSearch: (search: string) => void;
  onPick: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  /** Instead of options: loading, an error or "nothing matches". */
  message?: string | null;
  /** Below the options, e.g. "Type to find more". */
  more?: string | null;
  /** A button at the bottom, e.g. "Add brand". */
  action?: { label: string; onClick: () => void };
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const change = (next: boolean) => {
    setOpen(next);
    if (!next) onSearch('');
  };
  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger
        render={
          <Button
            type='button'
            id={id}
            variant='outline'
            role='combobox'
            aria-label={label ? (text ? `${label}: ${text}` : label) : undefined}
            aria-expanded={open}
            aria-controls={listId}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            disabled={disabled}
            className={cn(
              // Looks like the inputs around it, not like a button.
              'border-input bg-transparent hover:bg-transparent aria-expanded:bg-transparent dark:bg-input/30',
              'min-w-0 justify-between font-normal',
              !text && 'text-muted-foreground',
              className
            )}
          />
        }
      >
        <span className='truncate'>{text || placeholder}</span>
        <Icons.chevronsUpDown className='size-4 shrink-0 opacity-50' aria-hidden='true' />
      </PopoverTrigger>
      <PopoverContent align='start' className='w-(--anchor-width) min-w-72 gap-0 p-0'>
        <Command id={listId} label={searchPlaceholder} shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            value={search}
            onValueChange={onSearch}
          />
          {message ? (
            <Quiet live>{message}</Quiet>
          ) : (
            <CommandList>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                    onSelect={() => {
                      onPick(option.value);
                      change(false);
                    }}
                  >
                    <Icons.check
                      aria-hidden='true'
                      className={cn('size-4 shrink-0', option.value !== value && 'opacity-0')}
                    />
                    <span className='flex min-w-0 flex-col'>
                      {option.label}
                      {option.hint && (
                        <span className='text-muted-foreground text-xs'>{option.hint}</span>
                      )}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          )}
          {!message && more && <Quiet>{more}</Quiet>}
        </Command>
        {action && (
          <div className='border-t p-1'>
            <Button
              type='button'
              variant='ghost'
              className='w-full justify-start'
              onClick={() => {
                change(false);
                action.onClick();
              }}
            >
              <Icons.add className='size-4' aria-hidden='true' />
              {action.label}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

const Quiet = ({ live = false, children }: { live?: boolean; children: ReactNode }) => (
  <p role={live ? 'status' : undefined} className='text-muted-foreground px-3 py-2 text-sm'>
    {children}
  </p>
);
