'use client';

import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { toOffset, toPoint, type Offset } from '../lib/fake-projection';
import type { MapPoint, PinMapProps } from '../types';

/** Farther from the middle than this (pixels) and the map moves to the pin. */
const VIEW = { x: 150, y: 90 };
const ARROWS: Record<string, Offset> = {
  ArrowUp: { x: 0, y: -2 },
  ArrowDown: { x: 0, y: 2 },
  ArrowLeft: { x: -2, y: 0 },
  ArrowRight: { x: 2, y: 0 }
};

function inView(origin: MapPoint, point: MapPoint) {
  const { x, y } = toOffset(origin, point);
  return Math.abs(x) <= VIEW.x && Math.abs(y) <= VIEW.y;
}

/**
 * Drawn stand-in for a real map (MAP_PROVIDER=fake): distances are right, the streets are not.
 * Click or drag to place the pin; arrow keys move it by 10 metres.
 */
export function FakePinMap({
  label,
  pin,
  previousPin,
  centre,
  onMove,
  invalid,
  describedBy
}: PinMapProps) {
  const home = pin ?? centre;
  const [origin, setOrigin] = useState(home);
  // Another city or a far pin: show that place instead (adjust during render).
  if (home && (!origin || !inView(origin, home))) setOrigin(home);

  const drawing = (
    <>
      <Streets />
      {origin && previousPin && (
        <Marker offset={toOffset(origin, previousPin)}>
          <span className='border-muted-foreground bg-background block size-3 -translate-1/2 rounded-full border-2' />
          <span className='bg-background absolute top-2 rounded px-1 text-xs whitespace-nowrap'>
            Old pin
          </span>
        </Marker>
      )}
      {origin && pin && (
        <Marker offset={toOffset(origin, pin)}>
          <Icons.mapPin className='text-primary fill-background size-9 -translate-x-1/2 -translate-y-full' />
        </Marker>
      )}
      <span className='bg-background text-muted-foreground absolute top-2 right-2 rounded px-1.5 py-0.5 text-xs'>
        Test map
      </span>
    </>
  );
  const box = 'bg-muted relative block h-44 w-full overflow-hidden rounded-lg border md:h-60';

  if (!onMove) {
    return (
      <div role='img' aria-label={label} className={box}>
        {drawing}
      </div>
    );
  }

  const placeAt = (event: PointerEvent<HTMLElement>) => {
    if (!origin) return;
    const rect = event.currentTarget.getBoundingClientRect();
    onMove(
      toPoint(origin, {
        x: event.clientX - rect.left - rect.width / 2,
        y: event.clientY - rect.top - rect.height / 2
      })
    );
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = ARROWS[event.key];
    if (!step || !home) return;
    event.preventDefault();
    onMove(toPoint(home, step));
  };

  return (
    <button
      type='button'
      aria-label={label}
      aria-describedby={describedBy}
      className={cn(
        box,
        'focus-visible:ring-ring/50 cursor-crosshair outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-60',
        invalid && 'border-destructive'
      )}
      onPointerDown={placeAt}
      onPointerMove={(event) => event.buttons === 1 && placeAt(event)}
      onKeyDown={onKeyDown}
    >
      {drawing}
      {!pin && (
        <span className='bg-background absolute inset-x-2 bottom-2 rounded px-2 py-1.5 text-xs'>
          {origin ? 'Tap the map to place the pin' : 'Pick a city first'}
        </span>
      )}
    </button>
  );
}

function Marker({ offset, children }: { offset: Offset; children: ReactNode }) {
  return (
    <span
      className='pointer-events-none absolute'
      style={{ left: `calc(50% + ${offset.x}px)`, top: `calc(50% + ${offset.y}px)` }}
    >
      {children}
    </span>
  );
}

function Streets() {
  return (
    <svg
      aria-hidden='true'
      viewBox='0 0 400 200'
      preserveAspectRatio='xMidYMid slice'
      className='stroke-background pointer-events-none absolute inset-0 size-full'
    >
      <path
        d='M-10 60L410 95M-10 160L410 130M90 -10L130 210M250 -10L235 210M340 -10L370 210'
        strokeWidth='9'
        fill='none'
      />
      <rect x='150' y='20' width='70' height='42' rx='4' className='fill-success/20 stroke-none' />
    </svg>
  );
}
