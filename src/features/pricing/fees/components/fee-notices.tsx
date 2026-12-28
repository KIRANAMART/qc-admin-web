import { Button } from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import type { FeeKind, PlaceFees } from '../../types';
import { feesOwner, isDefault, placeName } from '../lib/places';

/** Why the fees of this place can't be changed right here, and what to do instead. */
export function FeeNotices({
  places,
  place,
  kind,
  inherited,
  starting,
  onStart,
  onOpen
}: {
  places: PlaceFees[];
  place: PlaceFees;
  kind: FeeKind;
  inherited: boolean;
  starting: boolean;
  onStart: () => void;
  onOpen: (code: string | null) => void;
}) {
  if (inherited && !starting) {
    return (
      <AuthBanner tone='info'>
        <div className='flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between'>
          <p>
            <strong>
              {placeName(place)} uses the fees of {feesOwner(places, place, kind)}.
            </strong>{' '}
            When they change, it changes here too.
          </p>
          {place.may_edit && (
            <Button type='button' variant='outline' size='sm' onClick={onStart}>
              Set own fees
            </Button>
          )}
        </div>
      </AuthBanner>
    );
  }
  const mine = places.find((one) => one.may_edit);
  if (!isDefault(place) || place.may_edit || !mine) return null;
  return (
    <AuthBanner tone='info'>
      <p>
        <strong>Only staff for all cities can change the default.</strong> You can set own fees for{' '}
        {placeName(mine)}.{' '}
        <button type='button' className='font-medium underline' onClick={() => onOpen(mine.code)}>
          Go to {placeName(mine)}
        </button>
      </p>
    </AuthBanner>
  );
}
