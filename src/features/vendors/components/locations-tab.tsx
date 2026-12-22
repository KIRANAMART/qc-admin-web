'use client';

import { parseAsString, useQueryState } from 'nuqs';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useVendorLocations } from '../api/use-vendor-locations';
import { locationsSummary } from '../lib/locations';
import { useVendorPage } from '../lib/vendor-page-context';
import { LocationCards } from './location-cards';
import { LocationSheet } from './location-sheet';
import { LocationsTable } from './locations-table';
import { NoLocations } from './no-locations';
import { TabSkeleton } from './tab-skeleton';

/** Read only: the vendor adds and changes locations in the vendor portal. */
export function LocationsTab() {
  const page = useVendorPage();
  return page && <Locations vendorId={page.vendor.id} />;
}

function Locations({ vendorId }: { vendorId: string }) {
  // In the URL, so the details can be shared and the back button closes them.
  const [openId, setOpenId] = useQueryState(
    'location',
    parseAsString.withOptions({ history: 'push' })
  );
  const { data: locations, isError, error, refetch } = useVendorLocations(vendorId);

  if (!locations) {
    return isError ? (
      <LoadError what='locations' error={error} onRetry={() => void refetch()} />
    ) : (
      <TabSkeleton label='Loading locations' />
    );
  }
  const onOpen = (id: string) => void setOpenId(id);
  return (
    <>
      {locations.length === 0 ? (
        <NoLocations />
      ) : (
        <div className='flex flex-col gap-3'>
          <p className='text-muted-foreground text-sm'>
            {locationsSummary(locations)} Only the vendor can change them.
          </p>
          <div className='hidden md:block'>
            <LocationsTable locations={locations} onOpen={onOpen} />
          </div>
          <div className='md:hidden'>
            <LocationCards locations={locations} onOpen={onOpen} />
          </div>
        </div>
      )}
      <LocationSheet locations={locations} openId={openId} onClose={() => void setOpenId(null)} />
    </>
  );
}
