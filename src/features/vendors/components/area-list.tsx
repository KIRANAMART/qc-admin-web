import { deliveryTimeText, radiusText } from '../lib/locations';
import type { VendorLocation } from '../types';
import { LocationStatusBadge } from './location-status-badge';

/** The same areas as text, also for locations that are not on the map yet. */
export function AreaList({ locations }: { locations: VendorLocation[] }) {
  return (
    <ul className='flex flex-col gap-2' aria-label='Delivery areas'>
      {locations.map((location) => (
        <li
          key={location.id}
          className='flex items-center justify-between gap-3 rounded-lg border p-3 text-sm'
        >
          <span className='flex min-w-0 flex-col gap-0.5'>
            <span className='font-medium'>{location.name}</span>
            <span className='text-muted-foreground text-xs'>{areaText(location)}</span>
          </span>
          {location.status && <LocationStatusBadge status={location.status} />}
        </li>
      ))}
    </ul>
  );
}

function areaText(location: VendorLocation): string {
  const radius = radiusText(location);
  if (!radius) return 'No radius yet, not on the map';
  const time = deliveryTimeText(location);
  return `${radius} around the shop${time ? `, in ${time}` : ''}`;
}
