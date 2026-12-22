'use client';

import { useCityOptions } from '@/features/stores/api/use-city-options';
import { ScopeOptions } from './scope-options';

/** The cities of a staff user's scope (KAN-267). */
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
  const cities = useCityOptions(canList);
  const options = cities.data?.map(({ id, name, code, state }) => ({
    id,
    name,
    detail: `${code}, ${state}`
  }));
  return (
    <ScopeOptions
      label={label}
      what='cities'
      options={options}
      query={cities}
      selected={selected}
      onChange={onChange}
      blocked={canList ? undefined : 'You need access to Cities to change this list.'}
      empty='No cities yet. Add one in Stores > Cities.'
      error={error}
    />
  );
}
