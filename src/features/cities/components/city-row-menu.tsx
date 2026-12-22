'use client';

import { useRouter } from 'next/navigation';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { cityHistoryHref, cityStoresHref, editCityHref } from '../lib/paths';
import type { City, CityAbilities } from '../types';

/** Row actions. No delete in Release 1, and the status changes only in the edit form. */
export function CityRowMenu({ city, abilities }: { city: City; abilities: CityAbilities }) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='outline' size='icon' aria-label={`Actions for ${city.name}`} />}
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-52'>
        {abilities.canEdit && (
          <DropdownMenuItem onClick={() => router.push(editCityHref(city.id))}>
            Edit
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => router.push(cityStoresHref(city.id))}>
          View stores
        </DropdownMenuItem>
        {abilities.canViewHistory && (
          <DropdownMenuItem onClick={() => router.push(cityHistoryHref(city.id))}>
            View change history
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
