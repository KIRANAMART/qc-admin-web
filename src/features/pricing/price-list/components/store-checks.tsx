'use client';

import type { ReactNode } from 'react';
import { Checkbox, Field, FieldContent, FieldDescription, FieldLabel } from '@kiranamart/ui-web';

export interface StoreCheck {
  id: string;
  name: string;
  hint: ReactNode;
  disabled?: boolean;
}

/** Ticks for stores, with what the price is there now. */
export function StoreChecks({
  idPrefix,
  label,
  stores,
  chosen,
  disabled = false,
  invalid = false,
  onChange
}: {
  idPrefix: string;
  label: string;
  stores: StoreCheck[];
  chosen: string[];
  disabled?: boolean;
  invalid?: boolean;
  onChange: (ids: string[]) => void;
}) {
  return (
    <div role='group' aria-label={label} className='flex max-h-64 flex-col gap-2 overflow-y-auto'>
      {stores.map((store) => {
        const id = `${idPrefix}-${store.id}`;
        const off = disabled || store.disabled;
        return (
          <FieldLabel key={store.id} htmlFor={id}>
            <Field orientation='horizontal' data-disabled={off || undefined}>
              <Checkbox
                id={id}
                checked={chosen.includes(store.id)}
                disabled={off}
                aria-label={store.name}
                aria-invalid={invalid || undefined}
                onCheckedChange={(checked) =>
                  onChange(
                    checked === true
                      ? [...chosen, store.id]
                      : chosen.filter((other) => other !== store.id)
                  )
                }
              />
              <FieldContent>
                <span className='font-medium'>{store.name}</span>
                <FieldDescription>{store.hint}</FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        );
      })}
    </div>
  );
}
