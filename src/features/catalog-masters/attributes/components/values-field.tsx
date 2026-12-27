'use client';

import { useRef } from 'react';
import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLegend,
  FieldSet,
  Input,
  useFieldContext,
  useFieldInvalid
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { DragHandle, DropLine } from '../../shared/components/drag-handle';
import { moved, useDragOrder } from '../../shared/hooks/use-drag-order';
import { countOf } from '../../shared/lib/format';
import { MAX_LABEL, MAX_VALUES, newValue, valuesProblem, type ValueInput } from '../lib/values';

/** The answers of a choice, in shop order. A value that products use can only get a new name. */
export function ValuesField({ disabled }: { disabled: boolean }) {
  const field = useFieldContext<ValueInput[]>();
  const isInvalid = useFieldInvalid();
  const values = field.state.value;
  const wrong = new Set(isInvalid ? valuesProblem(values)?.keys : []);
  /** The line that gets the focus once it is on the screen. */
  const focusKey = useRef<string | null>(null);
  const order = useDragOrder({
    ids: values.map(({ key }) => key),
    disabled,
    onMove: (from, to) => field.handleChange(moved(values, from, to))
  });

  const add = (at: number) => {
    if (values.length >= MAX_VALUES) return;
    const value = newValue();
    focusKey.current = value.key;
    field.handleChange(values.toSpliced(at, 0, value));
  };

  return (
    <FieldSet>
      <FieldLegend variant='label'>
        Values<span aria-hidden='true'> *</span>
      </FieldLegend>
      <Field data-invalid={isInvalid || undefined}>
        <ol className='flex flex-col gap-2'>
          {values.map((value, index) => {
            const name = value.label.trim() || `value ${index + 1}`;
            return (
              <li
                key={value.key}
                ref={order.itemRef(value.key)}
                className={
                  order.dragging === index
                    ? 'relative flex items-center gap-1.5 opacity-40'
                    : 'relative flex items-center gap-1.5'
                }
              >
                <DropLine at={order.lineAt(index)} />
                {!disabled && <DragHandle name={name} order={order} index={index} />}
                <Input
                  ref={(input) => {
                    if (input && focusKey.current === value.key) {
                      focusKey.current = null;
                      input.focus();
                    }
                  }}
                  aria-label={`Value ${index + 1}`}
                  aria-invalid={wrong.has(value.key) || undefined}
                  autoComplete='off'
                  maxLength={MAX_LABEL}
                  placeholder='e.g. Vanilla'
                  className='min-w-0 flex-1'
                  value={value.label}
                  onChange={(e) =>
                    field.handleChange(values.with(index, { ...value, label: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    // Enter is "next value" here, not "save".
                    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    add(index + 1);
                  }}
                />
                {value.products > 0 && (
                  <span className='text-muted-foreground shrink-0 text-xs'>
                    {value.products.toLocaleString('en-IN')} used
                  </span>
                )}
                {!disabled && (
                  <Button
                    type='button'
                    variant='outline'
                    size='icon'
                    aria-label={`Remove ${name}`}
                    title={
                      value.products > 0
                        ? `${countOf(value.products, 'product uses it', 'products use it')}`
                        : undefined
                    }
                    disabled={value.products > 0}
                    onClick={() => field.handleChange(values.toSpliced(index, 1))}
                  >
                    <Icons.close aria-hidden='true' />
                  </Button>
                )}
              </li>
            );
          })}
        </ol>
        {isInvalid && <FieldError errors={field.state.meta.errors} />}
        {!disabled && (
          <div className='flex flex-wrap items-center gap-3'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={values.length >= MAX_VALUES}
              onClick={() => add(values.length)}
            >
              + Add value
            </Button>
            <FieldDescription className='text-xs'>
              Customers see them in this order
            </FieldDescription>
          </div>
        )}
      </Field>
    </FieldSet>
  );
}
