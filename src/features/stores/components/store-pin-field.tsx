'use client';

import { useId, useState, type ReactNode } from 'react';
import { Button, FieldError } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { useMapAdapter } from '@/features/maps/components/map-adapter-provider';
import {
  formatDistance,
  formatPoint,
  googleMapsHref,
  metresBetween
} from '@/features/maps/lib/coordinates';
import type { MapPoint } from '@/features/maps/types';

/**
 * Where the store is: a map with a pin when there is a map provider, else (or when the map
 * fails, or by choice) two typed numbers. Both write the same two form fields.
 */
export function StorePinField({
  pin,
  savedPin,
  centre,
  error,
  onMove,
  search,
  typedFields
}: {
  pin: MapPoint | null;
  /** The pin before this edit; drawn as "Old pin" once the new one differs. */
  savedPin: MapPoint | null;
  /** Centre of the picked city. */
  centre: MapPoint | null;
  /** Message for the pin, shown under the map. The typed fields show their own. */
  error: string | undefined;
  onMove: (point: MapPoint) => void;
  /** The address search, when there is one. Works with the map and with typed numbers. */
  search?: ReactNode;
  /** The latitude and longitude inputs. */
  typedFields: ReactNode;
}) {
  const adapter = useMapAdapter();
  const [mode, setMode] = useState<'map' | 'typed' | 'failed'>('map');
  const errorId = useId();

  const moved = pin && savedPin ? metresBetween(savedPin, pin) : 0;
  const movedText = moved > 0 ? ` Moved ${formatDistance(moved)}.` : '';

  if (adapter && mode === 'map') {
    const message = pin ? error : error && 'Place the pin on the map';
    // Focus lands here when the pin is the first wrong field, whatever the map provider draws.
    return (
      <div
        className='flex flex-col gap-2 outline-none'
        tabIndex={-1}
        data-pin-invalid={message ? '' : undefined}
      >
        {search}
        <adapter.PinMap
          label='Map pin. Click or drag to place it, or use the arrow keys.'
          pin={pin}
          previousPin={moved > 0 ? savedPin : null}
          centre={centre}
          onMove={onMove}
          invalid={Boolean(message)}
          describedBy={message ? errorId : undefined}
          onFail={() => setMode('failed')}
        />
        {message && <FieldError id={errorId}>{message}</FieldError>}
        {pin && (
          <p className='text-muted-foreground text-sm'>
            {formatPoint(pin)}.{movedText} Drag the pin to the rider pickup door.
          </p>
        )}
        <div>
          <Button type='button' variant='ghost' size='sm' onClick={() => setMode('typed')}>
            Type the location instead
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-3'>
      {mode === 'failed' && (
        <AuthBanner tone='warning'>
          <p>
            The map didn&apos;t load. Type the location instead, or{' '}
            <button type='button' className='font-medium underline' onClick={() => setMode('map')}>
              try again
            </button>
            .
          </p>
        </AuthBanner>
      )}
      {search}
      {typedFields}
      <p className='text-muted-foreground text-sm'>
        Use the point of the rider pickup door.{movedText}
        {pin && (
          <>
            {' '}
            <a
              href={googleMapsHref(pin)}
              target='_blank'
              rel='noreferrer'
              className='text-primary inline-flex items-center gap-1 font-medium hover:underline'
            >
              Check it in Google Maps
              <Icons.externalLink className='size-3.5' aria-hidden='true' />
            </a>
          </>
        )}
      </p>
      {adapter && mode === 'typed' && (
        <div>
          <Button type='button' variant='ghost' size='sm' onClick={() => setMode('map')}>
            Use the map
          </Button>
        </div>
      )}
    </div>
  );
}
