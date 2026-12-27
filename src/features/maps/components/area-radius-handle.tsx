'use client';

import type { KeyboardEvent, PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { ARROWS, HANDLE_CLASS, LABEL_CLASS, type AreaToolOf } from '../lib/area-drawing';

/** The edge of the circle: drag it or use the arrow keys. */
export function AreaRadiusHandle({
  tool,
  scale,
  onGrab
}: {
  tool: AreaToolOf<'radius'>;
  scale: number;
  onGrab: (event: PointerEvent) => void;
}) {
  const x = (tool.radiusKm * 1000) / scale;
  const onKeyDown = (event: KeyboardEvent) => {
    const direction = ARROWS[event.key];
    if (!direction) return;
    event.preventDefault();
    tool.onChange(tool.radiusKm + (direction.x - direction.y) * tool.step);
  };
  return (
    <>
      <line
        x2={x}
        className='stroke-foreground pointer-events-none'
        strokeWidth='2'
        strokeDasharray='4 3'
      />
      <text x={x / 2} y={-8} textAnchor='middle' className={LABEL_CLASS}>
        {tool.radiusKm.toFixed(1)} km
      </text>
      <circle
        role='slider'
        tabIndex={0}
        aria-label='Radius on the map'
        aria-valuemin={tool.min}
        aria-valuemax={tool.max}
        aria-valuenow={tool.radiusKm}
        aria-valuetext={`${tool.radiusKm.toFixed(1)} km`}
        cx={x}
        r='9'
        strokeWidth='3'
        className={cn(HANDLE_CLASS, 'stroke-primary')}
        onPointerDown={onGrab}
        onKeyDown={onKeyDown}
      />
    </>
  );
}
