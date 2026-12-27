'use client';

import { cn } from '@/lib/utils';
import { HANDLE_CLASS, type AreaToolOf } from '../lib/area-drawing';
import type { Offset } from '../lib/fake-projection';
import type { MapPoint } from '../types';

/** A shape that is still being drawn. */
export function AreaOpenLine({
  tool,
  at
}: {
  tool: AreaToolOf<'draw'>;
  at: (point: MapPoint) => Offset;
}) {
  const corners = tool.points.map(at);
  const canClose = corners.length >= 3;
  return (
    <>
      <polyline
        points={corners.map(({ x, y }) => `${x},${y}`).join(' ')}
        className='stroke-primary pointer-events-none fill-none'
        strokeWidth='3'
      />
      {corners.map(({ x, y }, i) =>
        i === 0 && canClose ? (
          <circle
            key='first'
            role='button'
            tabIndex={0}
            aria-label='Close the shape'
            cx={x}
            cy={y}
            r='9'
            strokeWidth='3'
            className={cn(HANDLE_CLASS, 'stroke-primary cursor-pointer')}
            onPointerDown={(event) => {
              event.stopPropagation();
              tool.onClose();
            }}
            onKeyDown={(event) => event.key === 'Enter' && tool.onClose()}
          />
        ) : (
          <circle
            // Corners are only added at the end, so the place in the list names them.
            key={`corner-${i + 1}`}
            cx={x}
            cy={y}
            r='6'
            strokeWidth='3'
            className='fill-background stroke-primary pointer-events-none'
          />
        )
      )}
    </>
  );
}
