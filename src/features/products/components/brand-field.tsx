'use client';

import { useFieldContext } from '@kiranamart/ui-web';
import { SearchPicker } from '@/components/search-picker';
import { useBrandSearch } from '../hooks/use-brand-search';
import { NO_BRAND_PICKED, type Picked } from '../schemas/product';
import { FieldShell } from './field-shell';

/** The brand, or the answer "No brand". A hidden brand can't be picked, only kept. */
export function BrandField({
  disabled,
  unknown = null,
  onAdd
}: {
  disabled: boolean;
  /** What a vendor wrote, when it is not in Brands. */
  unknown?: string | null;
  onAdd?: () => void;
}) {
  const field = useFieldContext<Picked | null>();
  const { brands, search, onSearch, options, message, noneFound, more } = useBrandSearch({
    hiddenOff: true
  });
  const { value } = field.state;
  const none = {
    value: NO_BRAND_PICKED.id,
    label: NO_BRAND_PICKED.name,
    hint: 'Loose vegetables…'
  };
  return (
    <FieldShell
      label='Brand'
      required
      description={
        unknown && value === null ? (
          <>
            The vendor wrote &quot;{unknown}&quot;, which is not in Brands.{' '}
            {onAdd && (
              <button
                type='button'
                className='text-foreground font-medium underline underline-offset-4'
                onClick={onAdd}
              >
                Add {unknown}
              </button>
            )}
          </>
        ) : (
          'Or "No brand"'
        )
      }
    >
      {({ id, 'aria-invalid': invalid, 'aria-describedby': describedBy }) => (
        <SearchPicker
          id={id}
          text={value?.name ?? null}
          value={value?.id ?? null}
          placeholder='Pick a brand'
          searchPlaceholder='Search brands'
          options={search ? options : [none, ...options]}
          search={search}
          onSearch={onSearch}
          message={message ?? (noneFound && search ? 'No brand matches.' : null)}
          more={more}
          action={onAdd && { label: 'Add brand', onClick: onAdd }}
          onPick={(picked) => {
            const brand = brands.find((one) => one.id === picked);
            field.handleChange(brand ? { id: brand.id, name: brand.name } : NO_BRAND_PICKED);
          }}
          disabled={disabled}
          invalid={invalid}
          describedBy={describedBy}
          className='w-full'
        />
      )}
    </FieldShell>
  );
}
