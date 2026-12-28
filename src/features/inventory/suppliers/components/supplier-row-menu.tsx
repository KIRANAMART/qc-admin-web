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
import {
  editSupplierHref,
  orderFromSupplierHref,
  purchaseOrdersHref
} from '../../shared/lib/paths';
import type { BuyingAbilities, Supplier } from '../../types';

export function SupplierRowMenu({
  supplier: { id, name, active },
  abilities,
  onSwitchOff,
  onSwitchOn,
  onDelete
}: {
  supplier: Supplier;
  abilities: BuyingAbilities;
  onSwitchOff: () => void;
  onSwitchOn: () => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const { canCreateOrders, canEditSuppliers, canViewOrders, canDeleteSuppliers } = abilities;
  if (!canCreateOrders && !canEditSuppliers && !canViewOrders && !canDeleteSuppliers) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='outline' size='icon' aria-label={`Actions for ${name}`} />}
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-52'>
        {canCreateOrders && active && (
          <DropdownMenuItem onClick={() => router.push(orderFromSupplierHref(id))}>
            New purchase order
          </DropdownMenuItem>
        )}
        {canEditSuppliers && (
          <DropdownMenuItem onClick={() => router.push(editSupplierHref(id))}>
            Edit
          </DropdownMenuItem>
        )}
        {canViewOrders && (
          <DropdownMenuItem
            onClick={() =>
              router.push(purchaseOrdersHref({ store: 'all', status: 'all', supplier: id }))
            }
          >
            See orders
          </DropdownMenuItem>
        )}
        {canEditSuppliers && (
          <DropdownMenuItem onClick={active ? onSwitchOff : onSwitchOn}>
            Switch {active ? 'off' : 'on'}
          </DropdownMenuItem>
        )}
        {canDeleteSuppliers && (
          <DropdownMenuItem variant='destructive' onClick={onDelete}>
            Delete
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
