import { useState } from 'react';
import type { PickerOption } from '@/components/search-picker';
import { useBrandList } from '@/features/catalog-masters/brands/api/use-brand-list';
import type { Brand } from '@/features/catalog-masters/brands/types';
import { useDebounce } from '@/hooks/use-debounce';

const PER_PAGE = 20;

/** Brands for a picker, searched on the server: there can be thousands. */
export function useBrandSearch({ hiddenOff = false }: { hiddenOff?: boolean } = {}) {
  const [search, setSearch] = useState('');
  const list = useBrandList({
    search: useDebounce(search, 300),
    status: null,
    registered: null,
    sort: 'name',
    direction: 'asc',
    page: 1,
    perPage: PER_PAGE
  });
  const brands: Brand[] = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  return {
    brands,
    search,
    onSearch: setSearch,
    options: brands.map(({ id, name, status }): PickerOption => {
      const hidden = status === 'hidden';
      return {
        value: id,
        label: name,
        hint: hidden ? 'Hidden' : undefined,
        disabled: hidden && hiddenOff
      };
    }),
    message: list.isPending ? 'Loading…' : list.isError ? "Couldn't load the brands." : null,
    noneFound: list.data !== undefined && total === 0,
    more: total > brands.length ? `${total - brands.length} more. Type to find them.` : null
  };
}
