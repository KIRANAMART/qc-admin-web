import Link from 'next/link';
import { Skeleton } from '@kiranamart/ui-web';
import { DELIVERY_LABELS } from '@/features/vendor-applications/lib/labels';
import { attentionText } from '../lib/format';
import { vendorHref } from '../lib/paths';
import type { VendorAbilities, VendorListItem, VendorSwitch } from '../types';
import { VendorRowMenu } from './vendor-row-menu';
import { VendorStatusBadge } from './vendor-status-badge';

/** VND-W2.1 below 768 px: tapping a card opens the vendor, its ⋯ button has the actions. */
export function VendorCards({
  vendors,
  loading,
  abilities,
  onSwitch
}: {
  vendors: VendorListItem[];
  loading: boolean;
  abilities: VendorAbilities;
  onSwitch: (vendor: VendorListItem, action: VendorSwitch) => void;
}) {
  if (loading) {
    return (
      <ul className='flex flex-col gap-2' aria-label='Loading vendors'>
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className='flex flex-col gap-2 rounded-lg border p-3'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='h-3 w-48' />
            <Skeleton className='h-3 w-40' />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className='flex flex-col gap-2' aria-label='Vendors'>
      {vendors.map((vendor) => (
        <li
          key={vendor.id}
          className='hover:bg-muted/50 relative flex items-start gap-2 rounded-lg border p-3'
        >
          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            {/* The link covers the whole card; only the menu button lies above it. */}
            <Link
              href={vendorHref(vendor.id)}
              className='text-sm font-semibold after:absolute after:inset-0'
            >
              {vendor.shop_name}
            </Link>
            <span className='text-muted-foreground text-xs'>
              {vendor.number} · {vendor.city.name}
            </span>
            <span className='text-muted-foreground text-xs'>
              {DELIVERY_LABELS[vendor.delivery_mode]} · {vendor.locations.total}{' '}
              {vendor.locations.total === 1 ? 'location' : 'locations'}
            </span>
            <span className='text-xs empty:hidden'>{attentionText(vendor)}</span>
          </div>
          <VendorStatusBadge status={vendor.status} />
          <div className='relative'>
            <VendorRowMenu vendor={vendor} abilities={abilities} onSwitch={onSwitch} />
          </div>
        </li>
      ))}
    </ul>
  );
}
