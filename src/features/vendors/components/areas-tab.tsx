'use client';

import { useState } from 'react';
import { EmptyPanel } from '@/components/empty-panel';
import { useMapAdapter } from '@/features/maps/components/map-adapter-provider';
import { LoadError } from '@/features/staff-users/components/load-error';
import { useVendorLocations } from '../api/use-vendor-locations';
import { toMapArea } from '../lib/map-areas';
import { useVendorPage } from '../lib/vendor-page-context';
import { AreaList } from './area-list';
import { NoLocations } from './no-locations';
import { TabSkeleton } from './tab-skeleton';

/** Where the vendor delivers: one circle around each location. Read only. */
export function AreasTab() {
  const page = useVendorPage();
  if (!page) return null;
  const { id, business } = page.vendor;
  if (business.delivery_mode === 'dark_store_stock') {
    return (
      <EmptyPanel
        title='Delivered from our dark stores'
        text='This vendor keeps its stock with us, so the area of each dark store applies. There is no own delivery area to show.'
      />
    );
  }
  return <Areas vendorId={id} shopName={business.shop_name} />;
}

function Areas({ vendorId, shopName }: { vendorId: string; shopName: string }) {
  const { data: locations, isError, error, refetch } = useVendorLocations(vendorId);
  const adapter = useMapAdapter();
  const [failed, setFailed] = useState(false);

  if (!locations) {
    return isError ? (
      <LoadError what='delivery areas' error={error} onRetry={() => void refetch()} />
    ) : (
      <TabSkeleton label='Loading delivery areas' />
    );
  }
  if (locations.length === 0) return <NoLocations />;

  const areas = locations.map(toMapArea).filter((area) => area !== null);
  const showMap = adapter !== null && !failed && areas.length > 0;
  return (
    <div className='flex flex-col gap-3'>
      <p className='text-muted-foreground text-sm'>
        Where this vendor delivers. Only the vendor can change it.
        {showMap && ' Green is open, grey is not.'}
        {areas.length > 0 && !showMap && ' The map is not available, so here is the list.'}
      </p>
      <div className={showMap ? 'grid items-start gap-4 lg:grid-cols-[2fr_1fr]' : undefined}>
        {showMap && (
          <adapter.AreaMap
            label={`Delivery areas of ${shopName}`}
            areas={areas}
            onFail={() => setFailed(true)}
          />
        )}
        <AreaList locations={locations} />
      </div>
    </div>
  );
}
