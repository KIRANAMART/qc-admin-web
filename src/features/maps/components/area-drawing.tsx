'use client';

import type { PointerEvent } from 'react';
import { metresBetween } from '../lib/coordinates';
import { LABEL_CLASS, SNAP } from '../lib/area-drawing';
import { toOffset, type Offset } from '../lib/fake-projection';
import type { AreaEditorMapProps, MapPoint } from '../types';
import { AreaCorners } from './area-corners';
import { AreaOpenLine } from './area-open-line';
import { AreaRadiusHandle } from './area-radius-handle';

/** What the pointer drags: the edge of the circle or a corner of the shape. */
export type Dragging = 'radius' | number | null;

/**
 * Areas, the store and the handles as SVG, with the store at 0,0. Every map puts this over its own
 * background, so drawing works and looks the same on the test map and on Google Maps.
 */
export function AreaDrawing({
  pin,
  area,
  savedArea,
  others,
  overlaps,
  invalid,
  tool,
  scale,
  pointOf,
  dragging,
  onDragging
}: Omit<AreaEditorMapProps, 'label' | 'hint' | 'onFail'> & {
  /** Metres per unit. */
  scale: number;
  pointOf: (event: PointerEvent) => MapPoint;
  dragging: Dragging;
  onDragging: (dragging: Dragging) => void;
}) {
  const at = (point: MapPoint) => toOffset(pin, point, scale);
  const line = (points: MapPoint[]) =>
    points
      .map(at)
      .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
      .join(' ');

  const grab = (event: PointerEvent, what: Dragging) => {
    // Keeps the drag when the pointer leaves the handle or the map.
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // The pointer is already gone; the drag then ends with the next move.
    }
    onDragging(what);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (dragging === null) return;
    // The button was let go somewhere we did not see.
    if (event.buttons === 0) return onDragging(null);
    const point = pointOf(event);
    if (tool?.kind === 'radius') tool.onChange(metresBetween(pin, point) / 1000);
    if (tool?.kind === 'edit' && typeof dragging === 'number') {
      tool.onMove(dragging, point, SNAP * scale);
    }
  };

  return (
    <g
      onPointerMove={onPointerMove}
      onPointerUp={() => onDragging(null)}
      onPointerCancel={() => onDragging(null)}
    >
      {others.map((other) => (
        <g key={other.id}>
          <polygon
            points={line(other.points)}
            className='fill-muted-foreground/15 stroke-muted-foreground'
            strokeWidth='2'
            strokeDasharray='6 4'
          />
          <text {...middle(other.points.map(at))} className={LABEL_CLASS}>
            {other.label}
          </text>
        </g>
      ))}
      {savedArea && (
        <polygon
          points={line(savedArea)}
          className='stroke-primary fill-none'
          strokeWidth='2'
          strokeDasharray='4 4'
        />
      )}
      {area && (
        <polygon
          points={line(area)}
          className={
            invalid ? 'fill-destructive/15 stroke-destructive' : 'fill-primary/20 stroke-primary'
          }
          strokeWidth='3'
        />
      )}
      {overlaps.map((piece) => (
        <polygon
          key={line(piece)}
          points={line(piece)}
          className='fill-destructive/50 stroke-destructive pointer-events-none'
          strokeWidth='3'
        />
      ))}
      <g className='pointer-events-none'>
        <circle r='5' className='fill-foreground stroke-background' strokeWidth='2' />
      </g>
      {tool?.kind === 'radius' && (
        <AreaRadiusHandle tool={tool} scale={scale} onGrab={(event) => grab(event, 'radius')} />
      )}
      {tool?.kind === 'draw' && <AreaOpenLine tool={tool} at={at} />}
      {tool?.kind === 'edit' && (
        <AreaCorners
          tool={tool}
          at={at}
          pointOf={pointOf}
          scale={scale}
          pin={pin}
          invalid={invalid}
          onGrab={grab}
        />
      )}
    </g>
  );
}

/** Middle of the box around an area, where its name goes. */
function middle(points: Offset[]) {
  const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
    textAnchor: 'middle' as const
  };
}
