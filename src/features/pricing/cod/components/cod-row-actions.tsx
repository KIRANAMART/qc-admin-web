'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import type { CodSetting } from '../../types';
import { cityName } from '../lib/cod-text';

/** Only a city with its own setting has more than one thing to do. */
export function CodRowActions({
  city,
  onChange,
  onRemove,
  onHistory
}: {
  city: CodSetting;
  onChange: () => void;
  onRemove: () => void;
  onHistory: () => void;
}) {
  if (!city.may_edit) return null;
  if (!city.own) {
    return (
      <Button
        type='button'
        variant='outline'
        size='sm'
        aria-label={`Change cash on delivery in ${cityName(city)}`}
        onClick={onChange}
      >
        Change
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant='outline' size='icon' aria-label={`Actions for ${cityName(city)}`} />
        }
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-52'>
        <DropdownMenuItem onClick={onChange}>Change</DropdownMenuItem>
        <DropdownMenuItem onClick={onRemove}>Back to the default</DropdownMenuItem>
        <DropdownMenuItem onClick={onHistory}>Change history</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
