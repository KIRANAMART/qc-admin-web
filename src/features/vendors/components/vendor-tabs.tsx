import Link from 'next/link';
import { cn } from '@/lib/utils';
import { vendorTabHref } from '../lib/paths';
import { vendorTabs } from '../lib/permissions';
import type { VendorAbilities } from '../types';

/** Tabs of the vendor page. Each one is its own route, so it can be linked and guarded. */
export function VendorTabs({
  vendorId,
  abilities,
  current
}: {
  vendorId: string;
  abilities: VendorAbilities;
  current: string;
}) {
  return (
    <nav aria-label='Vendor pages' className='flex gap-5 overflow-x-auto border-b text-sm'>
      {vendorTabs(abilities).map(({ key, label }) => {
        const active = key === current;
        return (
          <Link
            key={key}
            href={vendorTabHref(vendorId, key)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'border-b-2 py-2 whitespace-nowrap',
              active
                ? 'border-primary font-semibold'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
