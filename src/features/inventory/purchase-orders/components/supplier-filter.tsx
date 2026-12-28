'use client';

import { FilterSelect } from '@/components/filter-select';
import { useSupplierList } from '../../suppliers/api/use-supplier-list';

/** As many as one page may have; the search of the list finds the others by name. */
const MOST = 100;

export function SupplierFilter({
  value,
  onChange,
  className
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  className?: string;
}) {
  const { data } = useSupplierList({
    search: '',
    cityId: null,
    status: null,
    page: 1,
    perPage: MOST
  });
  return (
    <FilterSelect
      label='Supplier'
      value={value}
      options={(data?.data ?? []).map(({ id, name }) => ({ value: id, label: name }))}
      onChange={onChange}
      className={className}
    />
  );
}
