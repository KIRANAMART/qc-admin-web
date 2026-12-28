'use client';

import { useState } from 'react';
import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { SearchPicker, type PickerOption } from '@/components/search-picker';
import { FieldShell } from '@/features/products/components/field-shell';
import { useFieldContext } from '@/lib/form-context';

/** The chosen cities or stores as chips, with a search box to add one. The field holds their ids. */
export function PlacesField({
  one,
  options,
  names,
  disabled
}: {
  /** city, store */
  one: string;
  options: PickerOption[];
  /** Also of saved places that are not in the options. */
  names: ReadonlyMap<string, string>;
  disabled: boolean;
}) {
  const field = useFieldContext<string[]>();
  const [search, setSearch] = useState('');
  const chosen = field.state.value;
  const words = search.trim().toLowerCase();
  const found = options.filter(
    ({ value, label }) => !chosen.includes(value) && label.toLowerCase().includes(words)
  );
  return (
    <div className='flex flex-col gap-3'>
      {chosen.length > 0 && (
        <ul aria-label={`Chosen ${field.name}`} className='flex flex-wrap gap-2'>
          {chosen.map((id) => {
            const name = names.get(id) ?? 'Deleted';
            return (
              <li
                key={id}
                className='bg-accent text-accent-foreground flex max-w-full items-center gap-1 rounded-full border py-0.5 pr-0.5 pl-3 text-sm'
              >
                <span className='truncate'>{name}</span>
                {disabled ? (
                  <span className='w-2' />
                ) : (
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    aria-label={`Remove ${name}`}
                    className='size-7 rounded-full'
                    onClick={() => field.handleChange(chosen.filter((other) => other !== id))}
                  >
                    <Icons.close className='size-3.5' aria-hidden='true' />
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!disabled && (
        <FieldShell label={`Add a ${one}`} required>
          {({ id, 'aria-invalid': invalid, 'aria-describedby': describedBy }) => (
            <SearchPicker
              id={id}
              text={null}
              value={null}
              placeholder={one === 'store' ? 'Search store name or code' : `Search ${one}`}
              searchPlaceholder={one === 'store' ? 'Search store name or code' : `Search ${one}`}
              options={found}
              search={search}
              onSearch={setSearch}
              message={found.length === 0 ? 'Nothing matches.' : null}
              onPick={(value) => field.handleChange([...chosen, value])}
              invalid={invalid}
              describedBy={describedBy}
              className='w-full'
            />
          )}
        </FieldShell>
      )}
    </div>
  );
}
