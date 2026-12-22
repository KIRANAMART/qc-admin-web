'use client';

import { useStoreOptions } from '@/features/stores/api/use-store-options';
import { ScopeOptions } from './scope-options';

/** The stores of a staff user's scope, all in one city (KAN-268). */
export function ScopeStorePicker({
  cityIds,
  selected,
  onChange,
  canList,
  error
}: {
  cityIds: string[];
  selected: string[];
  onChange: (storeIds: string[]) => void;
  canList: boolean;
  error?: string;
}) {
  const cityId = cityIds.length === 1 ? cityIds[0]! : null;
  const stores = useStoreOptions(canList ? cityId : null);
  const options = stores.data?.map(({ id, name, code }) => ({ id, name, detail: code }));
  const blocked = !canList
    ? 'You need access to Dark stores to change this list.'
    : cityId === null
      ? 'Pick one city first.'
      : undefined;
  return (
    <ScopeOptions
      label='Stores *'
      what='stores'
      options={options}
      query={stores}
      selected={selected}
      onChange={onChange}
      blocked={blocked}
      empty='This city has no stores yet. Add one in Stores > Dark stores.'
      error={error}
    />
  );
}
