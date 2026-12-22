'use client';

import { useState } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@kiranamart/ui-web';
import { addressText } from '../lib/locations';
import type { VendorLocation } from '../types';
import { LocationDetails } from './location-details';

/** Side panel with one location; the whole screen on a phone. */
export function LocationSheet({
  locations,
  openId,
  onClose
}: {
  locations: VendorLocation[];
  openId: string | null;
  onClose: () => void;
}) {
  // Kept while the panel slides out, so it doesn't go empty first.
  const [shownId, setShownId] = useState(openId);
  if (openId && openId !== shownId) setShownId(openId);
  const location = locations.find((one) => one.id === shownId);

  return (
    <Sheet open={openId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md'>
        <SheetHeader className='pr-12'>
          <SheetTitle>{location?.name ?? 'Location not found'}</SheetTitle>
          <SheetDescription>
            {location ? addressText(location) : 'The vendor may have removed it.'}
          </SheetDescription>
        </SheetHeader>
        {location && <LocationDetails location={location} />}
      </SheetContent>
    </Sheet>
  );
}
