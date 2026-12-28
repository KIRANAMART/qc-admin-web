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
import { vendorRateHref } from '@/features/pricing/shared/lib/paths';
import { editVendorHref, vendorHistoryHref, vendorHref } from '../lib/paths';
import type { VendorAbilities, VendorListItem, VendorSwitch } from '../types';

/** Row actions. No delete in Release 1. */
export function VendorRowMenu({
  vendor,
  abilities,
  onSwitch
}: {
  vendor: VendorListItem;
  abilities: VendorAbilities;
  onSwitch: (vendor: VendorListItem, action: VendorSwitch) => void;
}) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant='outline' size='icon' aria-label={`Actions for ${vendor.shop_name}`} />
        }
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-52'>
        <DropdownMenuItem onClick={() => router.push(vendorHref(vendor.id))}>View</DropdownMenuItem>
        {abilities.canEdit && (
          <DropdownMenuItem onClick={() => router.push(editVendorHref(vendor.id))}>
            Edit
          </DropdownMenuItem>
        )}
        {abilities.canViewCommission && (
          <DropdownMenuItem onClick={() => router.push(vendorRateHref(vendor.id))}>
            Commission
          </DropdownMenuItem>
        )}
        {abilities.canViewHistory && (
          <DropdownMenuItem onClick={() => router.push(vendorHistoryHref(vendor.id))}>
            View change history
          </DropdownMenuItem>
        )}
        {abilities.canSwitch &&
          (vendor.status === 'active' ? (
            <DropdownMenuItem variant='destructive' onClick={() => onSwitch(vendor, 'suspend')}>
              Suspend
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => onSwitch(vendor, 'reactivate')}>
              Reactivate
            </DropdownMenuItem>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
