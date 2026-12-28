import { Button } from '@kiranamart/ui-web';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import type { FeeKind, PlaceFees } from '../../types';
import { chargesText, deliveryText } from '../lib/fees-text';
import { isDefault, ownPlacesIn, placeName, usedBy } from '../lib/places';

/** The places that don't follow this one. */
export function OwnPlacesCard({
  places,
  place,
  kind,
  onOpen
}: {
  places: PlaceFees[];
  place: PlaceFees;
  kind: FeeKind;
  onOpen: (code: string | null) => void;
}) {
  if (place.scope_type === 'store') return null;
  const own = ownPlacesIn(places, place, kind);
  if (own.length === 0 && !isDefault(place)) return null;
  return (
    <InfoCard
      title={isDefault(place) ? 'Places with their own fees' : 'Stores with their own fees'}
    >
      {own.length === 0 ? (
        <p className='text-muted-foreground text-sm'>Every city and store uses the default fees.</p>
      ) : (
        <ul className='flex flex-col divide-y'>
          {own.map((one) => (
            <li
              key={one.scope_id}
              className='flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0'
            >
              <span className='flex min-w-0 flex-col'>
                <span className='font-medium break-words'>{placeName(one)}</span>
                <span className='text-muted-foreground'>
                  {[
                    kind === 'delivery'
                      ? deliveryText(one.delivery.fees)
                      : chargesText(one.charges.fees),
                    usedBy(places, one, kind)
                  ]
                    .filter(Boolean)
                    .join('. ')}
                </span>
              </span>
              <Button
                type='button'
                variant='outline'
                size='sm'
                aria-label={`Open the fees of ${placeName(one)}`}
                onClick={() => onOpen(one.code)}
              >
                Open
              </Button>
            </li>
          ))}
        </ul>
      )}
    </InfoCard>
  );
}
