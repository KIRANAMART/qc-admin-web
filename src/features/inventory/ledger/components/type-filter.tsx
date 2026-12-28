'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { MovementType } from '../../types';
import { MOVEMENT_LABELS, MOVEMENT_TYPES } from '../lib/movement-text';

/** Several kinds can be shown at once. */
export function TypeFilter({
  value,
  onChange,
  className
}: {
  value: MovementType[];
  onChange: (types: MovementType[]) => void;
  className?: string;
}) {
  const [only] = value;
  const text =
    value.length === 0
      ? 'All'
      : value.length === 1 && only
        ? MOVEMENT_LABELS[only]
        : `${value.length} chosen`;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type='button'
            variant='outline'
            className={cn('justify-between font-normal', className)}
          />
        }
      >
        What: {text}
        <Icons.chevronDown className='size-4 opacity-50' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='start' className='w-52'>
        {MOVEMENT_TYPES.map((type) => (
          <DropdownMenuCheckboxItem
            key={type}
            checked={value.includes(type)}
            closeOnClick={false}
            onCheckedChange={(checked) =>
              onChange(
                MOVEMENT_TYPES.filter((one) => (one === type ? checked : value.includes(one)))
              )
            }
          >
            {MOVEMENT_LABELS[type]}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
