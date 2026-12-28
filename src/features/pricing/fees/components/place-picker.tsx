'use client';

import { useState } from 'react';
import { Badge } from '@kiranamart/ui-web';
import { SearchPicker } from '@/components/search-picker';
import type { FeeKind, PlaceFees } from '../../types';
import { feesHint, hasOwn, placeName } from '../lib/places';

const ALL = 'all';

/** All cities, a city or a store, and where its fees come from. */
export function PlacePicker({
  places,
  place,
  kind,
  onPick
}: {
  places: PlaceFees[];
  place: PlaceFees;
  kind: FeeKind;
  /** Null: all cities. */
  onPick: (code: string | null) => void;
}) {
  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  const options = places
    .map((one) => ({
      value: one.code ?? ALL,
      label: placeName(one),
      hint: feesHint(places, one, kind)
    }))
    .filter(({ label, hint }) => `${label} ${hint}`.toLowerCase().includes(words));
  return (
    <div className='flex flex-col gap-1.5 md:flex-row md:items-center md:gap-3'>
      <span aria-hidden='true' className='text-sm font-medium'>
        Fees for
      </span>
      <SearchPicker
        label='Fees for'
        text={placeName(place)}
        value={place.code ?? ALL}
        options={options}
        search={search}
        onSearch={setSearch}
        searchPlaceholder='Search city or store'
        onPick={(code) => onPick(code === ALL ? null : code)}
        message={options.length === 0 ? 'No place matches.' : null}
        className='w-full md:w-72'
      />
      {hasOwn(place, kind) && <Badge variant='info'>Own fees</Badge>}
    </div>
  );
}
