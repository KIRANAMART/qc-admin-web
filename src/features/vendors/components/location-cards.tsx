import { addressText, deliveryTimeText, radiusText, statusLine } from '../lib/locations';
import type { VendorLocation } from '../types';
import { LocationStatusBadge } from './location-status-badge';

/** Below 768 px: tapping a card opens the details. */
export function LocationCards({
  locations,
  onOpen
}: {
  locations: VendorLocation[];
  onOpen: (id: string) => void;
}) {
  return (
    <ul className='flex flex-col gap-2' aria-label='Locations'>
      {locations.map((location) => (
        <li key={location.id}>
          <button
            type='button'
            className='hover:bg-muted/50 focus-visible:ring-ring/50 flex w-full flex-col gap-1 rounded-lg border p-3 text-left outline-none focus-visible:ring-3'
            onClick={() => onOpen(location.id)}
          >
            <span className='flex w-full items-center justify-between gap-2'>
              <span className='text-sm font-semibold'>{location.name}</span>
              {location.status && <LocationStatusBadge status={location.status} />}
            </span>
            <span className='text-muted-foreground text-xs'>{addressText(location)}</span>
            <span className='text-muted-foreground text-xs empty:hidden'>
              {[statusLine(location), radiusText(location), deliveryTimeText(location)]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
