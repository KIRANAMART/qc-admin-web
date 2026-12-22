'use client';

import { useId, useState } from 'react';
import { Checkbox, Input, Label, Skeleton } from '@kiranamart/ui-web';
import { useCityOptions } from '@/features/stores/api/use-city-options';
import { LoadError } from './load-error';

/** From this many cities on, a search field helps. */
const SEARCH_FROM = 8;

/**
 * Picks the cities of a staff user's scope from the real list (KAN-267). The scope holds city ids;
 * a saved id that is not in the list stays ticked until someone removes it.
 */
export function ScopeCityPicker({
  label,
  selected,
  onChange,
  canList,
  error
}: {
  label: string;
  selected: string[];
  onChange: (cityIds: string[]) => void;
  canList: boolean;
  error?: string;
}) {
  const baseId = useId();
  const cities = useCityOptions(canList);
  const [search, setSearch] = useState('');

  const all = cities.data ?? [];
  const term = search.trim().toLowerCase();
  const shown = all.filter((city) =>
    [city.name, city.state, city.code].some((text) => text.toLowerCase().includes(term))
  );
  // Unticked ones stay visible until the panel closes, so a slip can be undone.
  const [savedIds] = useState(selected);
  const unknown = cities.data
    ? savedIds.filter((id) => !cities.data.some((city) => city.id === id))
    : [];

  const toggle = (id: string, checked: boolean) =>
    onChange(checked ? [...selected, id] : selected.filter((other) => other !== id));

  const option = (id: string, name: string, detail: string) => (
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
      {!canList ? (
        <p className='text-muted-foreground text-xs'>
          You need access to Cities to change this list.
        </p>
      ) : cities.isError ? (
        <LoadError what='cities' error={cities.error} onRetry={() => void cities.refetch()} />
      ) : cities.isPending ? (
        <div role='status' aria-label='Loading cities' className='flex flex-col gap-2'>
          <Skeleton className='h-5 w-48' />
          <Skeleton className='h-5 w-40' />
        </div>
      ) : (
        <>
          {all.length >= SEARCH_FROM && (
            <Input
              type='search'
              value={search}
              placeholder='Search cities'
              aria-label='Search cities'
              onChange={(e) => setSearch(e.target.value)}
              // Enter would save the whole panel.
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
          )}
          <div className='flex max-h-56 flex-col gap-2 overflow-y-auto rounded-md border p-3'>
            {unknown.map((id) => option(id, id, 'Not in the cities list'))}
            {shown.map((city) => option(city.id, city.name, `${city.code}, ${city.state}`))}
            {shown.length === 0 && (
              <p className='text-muted-foreground text-sm'>
                {all.length === 0 ? 'No cities yet. Add one in Stores > Cities.' : 'No city found.'}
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
