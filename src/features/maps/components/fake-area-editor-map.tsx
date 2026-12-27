'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { COMFORTABLE, reachOf, SNAP } from '../lib/area-drawing';
import { toPoint } from '../lib/fake-projection';
import type { AreaEditorMapProps, MapPoint } from '../types';
import { AreaDrawing, type Dragging } from './area-drawing';

// The drawing is 540 x 470 units with the store in the middle, all of it visible at any size.
const WIDTH = 540;
const HEIGHT = 470;
const ZOOM_STEP = 1.4;

/**
 * Drawn stand-in for a real map (MAP_PROVIDER=fake) to draw a service area on: distances are right,
 * the streets are not.
 */
export function FakeAreaEditorMap(props: AreaEditorMapProps) {
  const { label, pin, area, savedArea, overlaps, invalid, tool, hint } = props;
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<Dragging>(null);

  const farthest = reachOf(pin, area ?? savedArea);
  const [scale, setScale] = useState(farthest / COMFORTABLE);
  // A typed radius that doesn't fit zooms out. Not while dragging: the map would run away.
  if (dragging === null && farthest / scale > HEIGHT / 2) setScale(farthest / COMFORTABLE);

  function pointOf(event: PointerEvent): MapPoint {
    const rect = svgRef.current!.getBoundingClientRect();
    // Same as preserveAspectRatio "meet". A box without a size only exists in unit tests.
    const zoom = Math.min(rect.width / WIDTH, rect.height / HEIGHT) || 1;
    return toPoint(
      pin,
      {
        x: (event.clientX - rect.left - rect.width / 2) / zoom,
        y: (event.clientY - rect.top - rect.height / 2) / zoom
      },
      scale
    );
  }

  const wrong = invalid || overlaps.length > 0;
  return (
    <div
      role={tool ? 'group' : 'img'}
      aria-label={label}
      className={cn(
        'bg-muted relative h-75 w-full overflow-hidden rounded-lg border md:h-120',
        wrong && 'border-destructive'
      )}
    >
      <svg
        ref={svgRef}
        data-testid='area-map'
        viewBox={`${-WIDTH / 2} ${-HEIGHT / 2} ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio='xMidYMid meet'
        className={cn(
          'absolute inset-0 size-full',
          tool && 'touch-none',
          tool?.kind === 'draw' && 'cursor-crosshair'
        )}
        onPointerDown={(event) => {
          if (tool?.kind === 'draw') tool.onAdd(pointOf(event), SNAP * scale);
        }}
      >
        <Streets />
        <AreaDrawing
          {...props}
          scale={scale}
          pointOf={pointOf}
          dragging={dragging}
          onDragging={setDragging}
        />
      </svg>

      <Icons.mapPin
        aria-hidden='true'
        className='fill-background text-foreground pointer-events-none absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-full'
      />
      <span className='bg-background text-muted-foreground absolute top-2 left-2 rounded px-1.5 py-0.5 text-xs'>
        Test map
      </span>
      {tool && (
        <div className='absolute top-2 right-2 flex flex-col gap-1'>
          <Button
            type='button'
            variant='outline'
            size='icon'
            aria-label='Zoom in'
            onClick={() => setScale(Math.max(scale / ZOOM_STEP, (farthest / HEIGHT) * 2))}
          >
            <Icons.add className='size-4' aria-hidden='true' />
          </Button>
          <Button
            type='button'
            variant='outline'
            size='icon'
            aria-label='Zoom out'
            onClick={() => setScale(Math.min(scale * ZOOM_STEP, 150))}
          >
            <Icons.minus className='size-4' aria-hidden='true' />
          </Button>
        </div>
      )}
      {hint && (
        <p className='bg-background pointer-events-none absolute inset-x-2 bottom-2 rounded px-2 py-1.5 text-xs'>
          {hint}
        </p>
      )}
    </div>
  );
}

function Streets() {
  return (
    <g className='stroke-background pointer-events-none' aria-hidden='true'>
      <path
        d='M-900 -70L900 20M-900 135L900 90M-150 -500L-95 500M75 -500L45 500M215 -500L245 500M-900 -179L900 -146'
        strokeWidth='9'
        fill='none'
      />
      <rect
        x='-75'
        y='-128'
        width='75'
        height='42'
        rx='4'
        className='fill-success/20 stroke-none'
      />
      <rect x='125' y='28' width='60' height='52' rx='4' className='fill-success/20 stroke-none' />
    </g>
  );
}
