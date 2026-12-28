'use client';

import { useSelector } from '@tanstack/react-form';
import { Button, FieldError, toast, useFieldInvalid, useFieldContext } from '@kiranamart/ui-web';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import type { ProductToOrder } from '../../types';
import { useLowStockToOrder } from '../api/use-low-stock-to-order';
import { useOrderForm } from '../hooks/use-order-form';
import type { FactsById } from '../lib/line-facts';
import { AddProduct } from './add-product';
import { LINE_GRID, OrderLineRow } from './order-line-row';

/** The products of the order. */
export function LinesSection({
  facts,
  canUseLowStock,
  disabled,
  onAdd
}: {
  facts: FactsById;
  canUseLowStock: boolean;
  disabled: boolean;
  onAdd: (products: ProductToOrder[]) => void;
}) {
  const form = useOrderForm();
  const lines = useSelector(form.store, ({ values }) => values.lines);
  const storeId = useSelector(form.store, ({ values }) => values.storeId);
  const supplierId = useSelector(form.store, ({ values }) => values.supplierId);
  const lowStock = useLowStockToOrder();
  const has = (id: string) => lines.some((line) => line.id === id);

  const add = (product: ProductToOrder) => {
    const { id } = product.pack_size;
    if (!has(id)) onAdd([product]);
    const index = has(id) ? lines.findIndex((line) => line.id === id) : lines.length;
    // The next thing to type is how many; for one that is there already too.
    setTimeout(() => document.getElementById(`lines[${index}].pieces`)?.focus());
  };

  const addLow = async () => {
    try {
      const products = await lowStock.mutateAsync({ storeId, supplierId });
      const more = products.filter(({ pack_size: { id } }) => !has(id));
      onAdd(more);
      if (more.length > 0) {
        toast.success(`${countOf(more.length, 'product')} added from low stock`);
      } else {
        toast.info('Nothing more runs low that this supplier sells.');
      }
    } catch (error) {
      toast.error(toProblem(error, "Couldn't load the low stock list. Try again.").message);
    }
  };

  return (
    <InfoCard title='Products'>
      <div className='flex flex-col gap-4'>
        {lines.length > 0 && (
          <div className='rounded-lg border'>
            <div
              aria-hidden='true'
              className={`bg-muted hidden rounded-t-lg p-3 text-sm font-medium ${LINE_GRID}`}
            >
              <span>Product</span>
              <span>Pieces</span>
              <span>Price, no GST</span>
              <span>GST</span>
              <span className='text-right'>Amount</span>
              <span>Last price</span>
              <span />
            </div>
            <ul aria-label='Products of the order' className='flex flex-col divide-y'>
              {lines.map(({ id }, index) => {
                const known = facts.get(id);
                return (
                  known && (
                    <OrderLineRow
                      key={id}
                      index={index}
                      facts={known}
                      disabled={disabled}
                      onRemove={() =>
                        form.setFieldValue(
                          'lines',
                          lines.filter((line) => line.id !== id)
                        )
                      }
                    />
                  )
                );
              })}
            </ul>
          </div>
        )}
        <form.AppField name='lines'>
          {() => <LinesProblem empty={lines.length === 0} />}
        </form.AppField>
        <div className='flex flex-col gap-3 md:flex-row md:items-start'>
          <AddProduct
            storeId={storeId}
            supplierId={supplierId}
            disabled={disabled}
            isPicked={has}
            onPick={add}
          />
          {canUseLowStock && (
            <Button
              type='button'
              variant='outline'
              className='md:mt-[1.375rem]'
              disabled={disabled || supplierId === ''}
              loading={lowStock.isPending}
              onClick={() => void addLow()}
            >
              Add from low stock
            </Button>
          )}
        </div>
      </div>
    </InfoCard>
  );
}

function LinesProblem({ empty }: { empty: boolean }) {
  const field = useFieldContext<unknown[]>();
  const invalid = useFieldInvalid();
  if (invalid) {
    return (
      <div tabIndex={-1} aria-invalid='true'>
        <FieldError errors={field.state.meta.errors} />
      </div>
    );
  }
  return (
    empty && (
      <p className='text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm'>
        No products yet. Search below, or take the ones that run low.
      </p>
    )
  );
}
