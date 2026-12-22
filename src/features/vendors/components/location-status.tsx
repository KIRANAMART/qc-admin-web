import { statusLine } from '../lib/locations';
import type { VendorLocation } from '../types';
import { LocationStatusBadge } from './location-status-badge';

/** Badge plus one line: opening hours now, or what is missing. */
export function LocationStatus({ location }: { location: VendorLocation }) {
  if (!location.status) {
    return <span className='text-muted-foreground text-sm'>As our dark store</span>;
  }
  return (
    <div className='flex flex-col items-start gap-1'>
      <LocationStatusBadge status={location.status} />
      <span className='text-muted-foreground text-xs whitespace-normal'>
        {statusLine(location)}
      </span>
    </div>
  );
}
