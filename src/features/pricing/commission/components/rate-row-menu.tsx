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
import { vendorHref } from '@/features/vendors/lib/paths';
import type { CommissionAbilities, VendorRate } from '../../types';

export function RateRowMenu({
  rate,
  abilities,
  onChange,
  onRemove,
  onHistory
}: {
  rate: VendorRate;
  abilities: CommissionAbilities;
  onChange: () => void;
  onRemove: () => void;
  onHistory: () => void;
}) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant='outline' size='icon' aria-label={`Actions for ${rate.vendor_name}`} />
        }
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-52'>
        {abilities.canEdit && (
          <>
            <DropdownMenuItem onClick={onChange}>Change rate</DropdownMenuItem>
            <DropdownMenuItem onClick={onRemove}>Back to the default</DropdownMenuItem>
          </>
        )}
        <DropdownMenuItem onClick={onHistory}>Change history</DropdownMenuItem>
        {abilities.canViewVendors && (
          <DropdownMenuItem onClick={() => router.push(vendorHref(rate.vendor_id))}>
            Open vendor
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
