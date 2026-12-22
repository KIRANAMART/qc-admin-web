'use client';

import { useId, useState } from 'react';
import { Checkbox, Input, Label, Skeleton } from '@kiranamart/ui-web';
import { LoadError } from './load-error';

/** From this many options on, a search field helps. */
const SEARCH_FROM = 8;

export interface ScopeOption {
  id: string;
  name: string;
  /** Small text on the right, also searched, e.g. "BLR, Karnataka". */
  detail: string;
}

/**
 * Ticks the cities or stores of a staff user's scope from the real list. The scope holds ids;
 * a saved id that is not in the list stays ticked until someone removes it.
 */
export function ScopeOptions({
  label,
  what,
  options,
  query,
  selected,
  onChange,
  blocked,
  empty,
  error
}: {
  label: string;
  /** Plural, for the texts: "cities", "stores". */
  what: string;
  /** Undefined while loading or after an error. */
  options: ScopeOption[] | undefined;
  query: { isError: boolean; isPending: boolean; error: Error | null; refetch: () => unknown };
  selected: string[];
  onChange: (ids: string[]) => void;
  /** Why there is nothing to pick from yet; shown instead of the list. */
  blocked?: string;
  empty: string;
  error?: string;
}) {
  const baseId = useId();
  const [search, setSearch] = useState('');

  const all = options ?? [];
  const term = search.trim().toLowerCase();
  const shown = all.filter(({ name, detail }) => `${name} ${detail}`.toLowerCase().includes(term));
  // Unticked ones stay visible until the panel closes, so a slip can be undone.
  const [savedIds] = useState(selected);
  const unknown = options ? savedIds.filter((id) => !all.some((option) => option.id === id)) : [];

  const toggle = (id: string, checked: boolean) =>
    onChange(checked ? [...selected, id] : selected.filter((other) => other !== id));

  const row = ({ id, name, detail }: ScopeOption) => (
    <div key={id} className='flex items-center gap-2 text-sm'>
      <Checkbox
        id={`${baseId}-${id}`}
        checked={selected.includes(id)}
        onCheckedChange={(checked) => toggle(id, checked === true)}
        aria-invalid={error ? true : undefined}
      />
      <Label htmlFor={`${baseId}-${id}`} className='flex-1 font-normal'>
        {name}
      </Label>
      <span className='text-muted-foreground text-xs'>{detail}</span>
    </div>
  );

  return (
    <fieldset className='flex flex-col gap-2'>
      <legend className='mb-2 text-sm font-medium'>{label}</legend>
      {blocked ? (
        <p className='text-muted-foreground text-xs'>{blocked}</p>
      ) : query.isError ? (
        <LoadError what={what} error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isPending ? (
        <div role='status' aria-label={`Loading ${what}`} className='flex flex-col gap-2'>
          <Skeleton className='h-5 w-48' />
          <Skeleton className='h-5 w-40' />
        </div>
      ) : (
        <>
          {all.length >= SEARCH_FROM && (
            <Input
              type='search'
              value={search}
              placeholder={`Search ${what}`}
              aria-label={`Search ${what}`}
              onChange={(e) => setSearch(e.target.value)}
              // Enter would save the whole panel.
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
          )}
          <div className='flex max-h-56 flex-col gap-2 overflow-y-auto rounded-md border p-3'>
            {unknown.map((id) => row({ id, name: id, detail: `Not in the ${what} list` }))}
            {shown.map(row)}
            {shown.length === 0 && (
              <p className='text-muted-foreground text-sm'>
                {all.length === 0 ? empty : `No ${what} found.`}
              </p>
            )}
          </div>
        </>
      )}
      {error && (
        <p role='alert' className='text-destructive text-xs font-semibold'>
          {error}
        </p>
      )}
    </fieldset>
  );
}
