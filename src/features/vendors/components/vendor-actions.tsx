'use client';

import Link from 'next/link';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { editVendorHref } from '../lib/paths';
import type { Vendor, VendorAbilities, VendorSwitch } from '../types';

/** Suspend or Reactivate, and Edit. On phones they fill the row under the name. */
export function VendorActions({
  vendor,
  abilities,
  onSwitch
}: {
  vendor: Vendor;
  abilities: VendorAbilities;
  onSwitch: (action: VendorSwitch) => void;
}) {
  if (!abilities.canSwitch && !abilities.canEdit) return null;
  return (
    <div data-mobile-full='' className='flex gap-2 max-md:w-full max-md:*:flex-1'>
      {abilities.canSwitch &&
        (vendor.status === 'active' ? (
          <Button variant='destructive' onClick={() => onSwitch('suspend')}>
            Suspend
          </Button>
        ) : (
          <Button onClick={() => onSwitch('reactivate')}>Reactivate</Button>
        ))}
      {abilities.canEdit && (
        <Link href={editVendorHref(vendor.id)} className={buttonVariants({ variant: 'outline' })}>
          Edit
        </Link>
      )}
    </div>
  );
}
