'use client';

import type { KeyboardEvent, PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { ARROWS, HANDLE_CLASS, type AreaToolOf } from '../lib/area-drawing';
import { toPoint, type Offset } from '../lib/fake-projection';
import type { MapPoint } from '../types';

const NUDGE_METRES = 50;

/** The corners and sides of a closed shape: drag, add, remove, or use the keys. */
export function AreaCorners({
  tool,
  at,
  pointOf,
  scale,
  pin,
  invalid,
  onGrab
}: {
  tool: AreaToolOf<'edit'>;
  at: (point: MapPoint) => Offset;
  pointOf: (event: PointerEvent) => MapPoint;
  scale: number;
  pin: MapPoint;
  invalid: boolean;
  onGrab: (event: PointerEvent, index: number) => void;
}) {
  const corners = tool.points.map(at);
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const direction = ARROWS[event.key];
    if (direction) {
      event.preventDefault();
      const step = NUDGE_METRES / scale;
      const { x, y } = corners[index]!;
      tool.onMove(
        index,
        toPoint(pin, { x: x + direction.x * step, y: y + direction.y * step }, scale),
        // The keys must be able to leave an edge again.
        0
      );
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      tool.onRemove(index);
    }
  };
  return (
    <>
      {corners.map((from, i) => {
        const to = corners[(i + 1) % corners.length]!;
        return (
          <line
            key={`side-${i + 1}`}
            data-testid={`side-${i + 1}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            className='pointer-events-auto cursor-copy touch-none stroke-transparent'
            strokeWidth='14'
            onPointerDown={(event) => {
              tool.onInsert(i, pointOf(event));
              onGrab(event, i + 1);
            }}
          />
        );
      })}
      {corners.map(({ x, y }, i) => (
        <circle
          key={`corner-${i + 1}`}
          role='button'
          tabIndex={0}
          aria-label={`Point ${i + 1} of ${corners.length}`}
          aria-pressed={tool.selected === i}
          cx={x}
          cy={y}
          r={tool.selected === i ? 9 : 7}
          strokeWidth='3'
          className={cn(HANDLE_CLASS, invalid ? 'stroke-destructive' : 'stroke-primary')}
          onPointerDown={(event) => {
            tool.onSelect(i);
            onGrab(event, i);
          }}
          onFocus={() => tool.selected !== i && tool.onSelect(i)}
          onKeyDown={(event) => onKeyDown(event, i)}
        />
      ))}
    </>
  );
}
