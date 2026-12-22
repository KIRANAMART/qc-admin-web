import type { ReactNode } from 'react';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { formatPhone } from '@/features/vendor-applications/lib/format';
import { formatPoint, googleMapsHref } from '@/features/maps/lib/coordinates';
import { Icons } from '@/components/icons';
import { closureText, deliveryTimeText, groupHours, radiusText } from '../lib/locations';
import type { VendorLocation } from '../types';
import { LocationMap } from './location-map';
import { LocationStatus } from './location-status';

type Row = [string, ReactNode];

/** Everything the vendor entered for one location. Read only. */
export function LocationDetails({ location }: { location: VendorLocation }) {
  const own: Row[] = location.status
    ? [
        ['Radius', radiusText(location) ?? 'Not set'],
        ['Delivery time', deliveryTimeText(location) ?? 'Not set']
      ]
    : [];
  const hours: Row[] = location.hours
    ? groupHours(location.hours).map(({ days, text }): Row => [days, text])
    : location.status
      ? [['Hours', 'Not set']]
      : [];
  return (
    <div className='flex flex-col gap-4 px-4 pb-6'>
      <LocationStatus location={location} />
      <LocationMap location={location} />
      <InfoList
        rows={[
          ...own,
          ...hours,
          ...(location.status
            ? [['Next closure', closureText(location.closures[0])] satisfies Row]
            : []),
          ['Landmark', location.landmark],
          ['Contact', `${location.contact.name}, ${formatPhone(location.contact.phone)}`],
          [
            'Map pin',
            <a
              key='pin'
              href={googleMapsHref(location)}
              target='_blank'
              rel='noreferrer'
              aria-label={`${formatPoint(location)}, open in Google Maps`}
              className='text-primary inline-flex items-center gap-1 font-medium hover:underline'
            >
              {formatPoint(location)}
              <Icons.externalLink className='size-3.5' aria-hidden='true' />
            </a>
          ],
          [
            'Added',
            [formatDateTime(location.created_at), location.created_by_name]
              .filter(Boolean)
              .join(', by ')
          ],
          ['Last change', formatDateTime(location.updated_at)]
        ]}
      />
      <p className='text-muted-foreground text-sm'>The vendor changes this in the vendor portal.</p>
    </div>
  );
}
