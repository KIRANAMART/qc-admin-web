import { useState } from 'react';
import type { PickerOption } from '@/components/search-picker';
import { useTaxClassList } from '@/features/catalog-masters/tax-classes/api/use-tax-class-list';
import { formatHsn } from '@/features/catalog-masters/tax-classes/lib/hsn';
import { useDebounce } from '@/hooks/use-debounce';

const PER_PAGE = 20;

/** Tax classes for the product form, searched on the server by name or HSN code. */
export function useTaxClassSearch() {
  const [search, setSearch] = useState('');
  const list = useTaxClassList({
    search: useDebounce(search, 300),
    rate: null,
    sort: 'name',
    direction: 'asc',
    page: 1,
    perPage: PER_PAGE
  });
  const taxClasses = list.data?.data ?? [];
  const total = list.data?.meta.total ?? 0;
  return {
    taxClasses,
    /** GST rates for the "Add tax class" panel. */
    rates: list.data?.meta.gst_rates ?? [],
    search,
    onSearch: setSearch,
    options: taxClasses.map(({ id, name, hsn_code: code, gst_rate: rate }): PickerOption => ({
      value: id,
      label: name,
      hint: `HSN ${formatHsn(code)}, GST ${rate}%`
    })),
    message: list.isPending
      ? 'Loading…'
      : list.isError
        ? "Couldn't load the tax classes."
        : total === 0
          ? 'No tax class matches.'
          : null,
    more: total > taxClasses.length ? `${total - taxClasses.length} more. Type to find them.` : null
  };
}
