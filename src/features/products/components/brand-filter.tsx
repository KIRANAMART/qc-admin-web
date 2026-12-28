'use client';

import { SearchPicker } from '@/components/search-picker';
import { useMasterName } from '../api/use-master-name';
import { useBrandSearch } from '../hooks/use-brand-search';
import { NO_BRAND } from '../lib/url-state';

const ALL = '';

export function BrandFilter({
  value,
  onChange,
  withNoBrand = true,
  className
}: {
  /** Brand id or NO_BRAND. */
  value: string | null;
  onChange: (id: string | null) => void;
  /** Prices can't be filtered by products without a brand. */
  withNoBrand?: boolean;
  className?: string;
}) {
  const { search, onSearch, options, message, noneFound, more } = useBrandSearch();
  const name = useMasterName('brand', value === NO_BRAND ? null : value);
  const text = value === null ? 'All' : value === NO_BRAND ? 'No brand' : (name ?? '…');
  const fixed = [
    { value: ALL, label: 'All brands' },
    ...(withNoBrand ? [{ value: NO_BRAND, label: 'No brand' }] : [])
  ];
  return (
    <SearchPicker
      label='Brand'
      text={`Brand: ${text}`}
      value={value ?? ALL}
      options={search ? options : [...fixed, ...options]}
      search={search}
      onSearch={onSearch}
      searchPlaceholder='Search brands'
      onPick={(id) => onChange(id || null)}
      message={message ?? (noneFound && search ? 'No brand matches.' : null)}
      more={more}
      className={className}
    />
  );
}
