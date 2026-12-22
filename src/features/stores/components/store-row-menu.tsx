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
import { isSetUp } from '../lib/format';
import { editStoreHref, storeHistoryHref, storeHref } from '../lib/paths';
import type { StoreAbilities, StoreListItem, SwitchAction } from '../types';

/** Row actions. No delete in Release 1. */
export function StoreRowMenu({
  store,
  abilities,
  onSwitch
}: {
  store: StoreListItem;
  abilities: StoreAbilities;
  onSwitch: (store: StoreListItem, action: SwitchAction) => void;
}) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='outline' size='icon' aria-label={`Actions for ${store.name}`} />}
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-52'>
        <DropdownMenuItem onClick={() => router.push(storeHref(store.id))}>View</DropdownMenuItem>
        {abilities.canEdit && (
          <DropdownMenuItem onClick={() => router.push(editStoreHref(store.id))}>
            Edit
          </DropdownMenuItem>
        )}
        {abilities.canSwitch &&
          (store.status === 'open' ? (
            <DropdownMenuItem onClick={() => onSwitch(store, 'close')}>
              Close store
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              disabled={!isSetUp(store.setup)}
              onClick={() => onSwitch(store, 'open')}
            >
              Open store
            </DropdownMenuItem>
          ))}
        {abilities.canViewHistory && (
          <DropdownMenuItem onClick={() => router.push(storeHistoryHref(store.id))}>
            View change history
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
