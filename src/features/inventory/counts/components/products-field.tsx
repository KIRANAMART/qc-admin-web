'use client';

import { useState } from 'react';
import { FieldError, useFieldContext, useFieldInvalid } from '@kiranamart/ui-web';
import { stockName } from '../../shared/lib/text';
import { StockSearch } from '../../stock/components/stock-search';
import type { StartInput } from '../schemas/start';
import { ChosenList } from './chosen-list';

/** Single products, found by name or with the scanner. */
export function ProductsField({ storeId, disabled }: { storeId: string; disabled: boolean }) {
  const field = useFieldContext<StartInput['products']>();
  const invalid = useFieldInvalid();
  const [search, setSearch] = useState('');
  const chosen = field.state.value;
  return (
    <div className='flex flex-col gap-3'>
      <StockSearch
        storeId={storeId}
        search={search}
        onSearch={setSearch}
        isPicked={({ pack_size: size }) => chosen.some(({ id }) => id === size?.id)}
        onPick={({ pack_size: size }) => {
          if (size) field.handleChange([...chosen, { id: size.id, packSize: size }]);
          setSearch('');
        }}
      />
      {invalid && <FieldError errors={field.state.meta.errors} />}
      <ChosenList
        label='Chosen products'
        items={chosen.map(({ id, packSize }) => ({ id, name: stockName(packSize) }))}
        disabled={disabled}
        onRemove={(id) => field.handleChange(chosen.filter((one) => one.id !== id))}
      />
    </div>
  );
}
