'use client';

import { useState } from 'react';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { useMapAdapter } from '@/features/maps/components/map-adapter-provider';
import { formatKm2 } from '../lib/area-check';
import { otherAreas } from '../lib/area-text';
import type { StoreServiceArea } from '../types';
import { AreaLegend } from './area-legend';

/** The Service area tab without the right to change it: no tools and no Save. */
export function ServiceAreaSummary({
  view: { store, area, neighbours }
}: {
  view: StoreServiceArea;
}) {
  const adapter = useMapAdapter();
  const [failed, setFailed] = useState(false);
  const rows = area && [
    ['Type', area.radius_km === null ? 'Own shape' : `Radius, ${area.radius_km.toFixed(1)} km`],
    ['Size', formatKm2(area.area_km2)],
    ['Saved', savedText(area)]
  ];
  return (
    <div className='grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_18rem]'>
      {adapter && !failed ? (
        <div className='flex min-w-0 flex-col gap-2'>
          <adapter.AreaEditorMap
            label={`Map of the service area of ${store.name}`}
            pin={store}
            area={area?.points ?? null}
            savedArea={null}
            others={otherAreas(neighbours)}
            overlaps={[]}
            invalid={false}
            tool={null}
            onFail={() => setFailed(true)}
          />
          <AreaLegend />
        </div>
      ) : (
        <p className='text-muted-foreground rounded-lg border border-dashed p-6 text-sm'>
          There is no map to show here right now.
        </p>
      )}
      <section aria-label='Service area' className='flex flex-col gap-3'>
        <h2 className='font-semibold'>Service area</h2>
        {rows ? (
          <dl className='grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm'>
            {rows.map(([label, value]) => (
              <div key={label} className='contents'>
                <dt className='text-muted-foreground'>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className='text-sm'>No service area yet.</p>
        )}
        <p className='text-muted-foreground text-sm'>You can view this area but not change it.</p>
      </section>
    </div>
  );
}

const savedText = (area: NonNullable<StoreServiceArea['area']>) =>
  [formatDateTime(area.updated_at), area.updated_by && `by ${area.updated_by}`]
    .filter(Boolean)
    .join(', ');
