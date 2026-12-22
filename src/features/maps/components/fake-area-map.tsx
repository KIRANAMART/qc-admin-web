import { cn } from '@/lib/utils';
import { areaBounds, METRES_PER_DEGREE, metresPerLongitude } from '../lib/area-bounds';
import type { AreaMapProps, MapPoint } from '../types';
import { FakeStreets } from './fake-streets';

const VIEW = { width: 400, height: 240, margin: 14 };

/** Drawn stand-in for a real map (MAP_PROVIDER=fake): places and circles are right, streets are not. */
export function FakeAreaMap({ label, areas }: AreaMapProps) {
  const { north, south, east, west } = areaBounds(areas);
  const middle: MapPoint = { latitude: (north + south) / 2, longitude: (east + west) / 2 };
  const metresAcross = (east - west) * metresPerLongitude(middle);
  const metresDown = (north - south) * METRES_PER_DEGREE;
  const pixelsPerMetre = Math.min(
    (VIEW.width - 2 * VIEW.margin) / metresAcross,
    (VIEW.height - 2 * VIEW.margin) / metresDown
  );
  const spots = areas.map((area) => ({
    ...area,
    x:
      VIEW.width / 2 +
      (area.point.longitude - middle.longitude) * metresPerLongitude(middle) * pixelsPerMetre,
    y:
      VIEW.height / 2 +
      (middle.latitude - area.point.latitude) * METRES_PER_DEGREE * pixelsPerMetre,
    r: area.radiusKm * 1000 * pixelsPerMetre
  }));

  return (
    <div
      role='img'
      aria-label={label}
      className='bg-muted relative h-64 w-full overflow-hidden rounded-lg border md:h-80'
    >
      <FakeStreets />
      <svg
        aria-hidden='true'
        viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
        className='absolute inset-0 size-full'
      >
        {spots.map(({ id, x, y, r, active }) => (
          <circle
            key={id}
            cx={x}
            cy={y}
            r={r}
            strokeWidth='2'
            strokeDasharray={active ? undefined : '6 4'}
            className={cn(
              active
                ? 'fill-primary/15 stroke-primary'
                : 'fill-muted-foreground/15 stroke-muted-foreground'
            )}
          />
        ))}
        {/* After all circles, so none of them covers a name. */}
        {spots.map(({ id, x, y, label: name }) => (
          <g key={id}>
            <circle cx={x} cy={y} r='4' className='fill-foreground' />
            <text
              x={x}
              y={y - 9}
              textAnchor='middle'
              strokeWidth='4'
              paintOrder='stroke'
              className='fill-foreground stroke-background text-[11px] font-semibold'
            >
              {name}
            </text>
          </g>
        ))}
      </svg>
      <span className='bg-background text-muted-foreground absolute top-2 right-2 rounded px-1.5 py-0.5 text-xs'>
        Test map
      </span>
    </div>
  );
}
