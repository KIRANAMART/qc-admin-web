import type { OtherArea } from '@/features/maps/types';
import type { NeighbourArea } from '../types';
import { formatKm2, type AreaCheck } from './area-check';

/** Neighbours as the map draws them. */
export const otherAreas = (neighbours: NeighbourArea[]): OtherArea[] =>
  neighbours.map(({ store_id, code, name, points }) => ({
    id: store_id,
    label: `${code} ${name}`,
    points
  }));

/** "Overlaps Koramangala (BLR-02)." and what to do about it. */
export function overlapText({ overlaps, insideOf }: AreaCheck): { title: string; text: string } {
  if (insideOf) {
    return {
      title: `This store is inside the area of ${insideOf.name} (${insideOf.code}).`,
      text: 'Change that area first.'
    };
  }
  const names = overlaps.map(({ store }) => `${store.name} (${store.code})`).join(', ');
  const km2 = formatKm2(overlaps.reduce((sum, overlap) => sum + overlap.km2, 0));
  const by = overlaps.length === 1 ? 'that store' : 'those stores';
  return { title: `Overlaps ${names}.`, text: `${km2} is already served by ${by}.` };
}
