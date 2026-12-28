import type { ReactNode } from 'react';
import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { stepReach } from '../lib/steps';
import type { DeliveryInput } from '../schemas/delivery-fees';

const ROW =
  'grid grid-cols-[6.5rem_5.5rem_minmax(0,1fr)] gap-x-2 gap-y-1 md:grid-cols-[8rem_8rem_minmax(0,1fr)_2.5rem] md:gap-x-3';

/** The steps as rows: from which order, which fee, and up to where it counts. */
export function DeliverySteps({
  input,
  disabled,
  fromField,
  feeField,
  onRemove
}: {
  input: DeliveryInput;
  disabled: boolean;
  fromField: (i: number) => ReactNode;
  feeField: (i: number) => ReactNode;
  onRemove: (i: number) => void;
}) {
  return (
    <div className='flex flex-col gap-3'>
      <div aria-hidden='true' className={`${ROW} text-sm font-medium`}>
        <span>Order from, ₹</span>
        <span>Fee, ₹</span>
      </div>
      <ol aria-label='Steps' className='flex flex-col gap-3'>
        {input.steps.map((_, i) => (
          // The steps have no id; the fields are named by their place too.
          <li key={i} className={`${ROW} items-start`}>
            {fromField(i)}
            {feeField(i)}
            <span className='text-muted-foreground text-xs max-md:order-last max-md:col-span-3 md:pt-2.5'>
              {stepReach(input, i)}
            </span>
            {i > 0 && !disabled && (
              <Button
                type='button'
                variant='outline'
                size='icon'
                className='justify-self-end'
                aria-label={`Remove step ${i + 1}`}
                onClick={() => onRemove(i)}
              >
                <Icons.close className='size-4' aria-hidden='true' />
              </Button>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
