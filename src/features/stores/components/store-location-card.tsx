'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { useMapAdapter } from '@/features/maps/components/map-adapter-provider';
import { formatPoint, googleMapsHref } from '@/features/maps/lib/coordinates';
import type { Store } from '../types';

/** The pin on a map when there is a map provider; always the numbers and a Google Maps link. */
export function StoreLocationCard({ store }: { store: Store }) {
  const adapter = useMapAdapter();
  const [failed, setFailed] = useState(false);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Location</CardTitle>
      </CardHeader>
      <CardContent className='flex flex-col gap-3 text-sm'>
        {adapter && !failed && (
          <adapter.PinMap
            label={`Map pin of ${store.name}`}
            pin={store}
            centre={null}
            onFail={() => setFailed(true)}
          />
        )}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <span>{formatPoint(store)}</span>
          <a
            href={googleMapsHref(store)}
            target='_blank'
            rel='noreferrer'
            className='text-primary inline-flex items-center gap-1 font-medium hover:underline'
          >
            Open in Google Maps
            <Icons.externalLink className='size-3.5' aria-hidden='true' />
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
