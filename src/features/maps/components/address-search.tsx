'use client';

import { useId, useState } from 'react';
import { Button, Input, Label } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { useAddressSearch } from '../api/use-address-search';
import type { FoundPlace, MapPoint } from '../types';

const MIN_LETTERS = 3;

/** Search an address or place and pick a hit (STR-W2.2). `near` = hits around it come first. */
export function AddressSearch({
  near,
  onPick
}: {
  near: MapPoint | null;
  onPick: (place: FoundPlace) => void;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const search = useAddressSearch();

  const run = () => {
    const query = text.trim();
    search.reset();
    if (query.length < MIN_LETTERS) return setHint(`Enter at least ${MIN_LETTERS} letters`);
    setHint(null);
    search.mutate(
      { query, near },
      {
        onError: (error) => {
          // Signed out: the shared handler renews the session or asks to sign in again.
          if (error instanceof ApiError && error.status === 401) {
            void handleApiError(error, undefined, 'mutation');
          }
        }
      }
    );
  };

  const pick = (place: FoundPlace) => {
    setText(place.address);
    search.reset();
    onPick(place);
  };

  const places = search.data;
  const message =
    hint ??
    (search.isError ? search.error.message : null) ??
    (places?.length === 0 ? 'No address found. Try the area or a landmark nearby.' : null);

  return (
    <div className='flex flex-col gap-2'>
      <Label htmlFor={id}>Search address or place</Label>
      <div className='flex gap-2'>
        <Input
          id={id}
          type='search'
          value={text}
          maxLength={200}
          autoComplete='off'
          placeholder='e.g. ITPL Main Road, Whitefield'
          aria-describedby={message ? `${id}-message` : undefined}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault(); // Enter would save the store
            if (!search.isPending) run();
          }}
        />
        <Button
          type='button'
          variant='outline'
          loading={search.isPending}
          disabled={search.isPending}
          onClick={run}
        >
          Search
        </Button>
      </div>
      <div
        role='status'
        id={`${id}-message`}
        className='text-muted-foreground text-sm empty:hidden'
      >
        {message}
      </div>
      {places && places.length > 0 && (
        <ul aria-label='Addresses found' className='divide-y rounded-lg border'>
          {places.map((place) => (
            <li key={place.id}>
              <button
                type='button'
                className='hover:bg-muted focus-visible:ring-ring/50 flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm outline-none focus-visible:ring-3'
                onClick={() => pick(place)}
              >
                <Icons.mapPin className='text-muted-foreground mt-0.5 size-4 shrink-0' />
                {place.address}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
