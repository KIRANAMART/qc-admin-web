import type { MapArea } from '@/features/maps/types';
import type { VendorLocation } from '../types';
import { LOCATION_STATUS_LABELS } from './labels';

/** The circle of a location; null while the vendor has not set a radius. */
export function toMapArea(location: VendorLocation): MapArea | null {
  const { id, name, status, radius_km: radiusKm } = location;
  if (radiusKm === null || status === null) return null;
  const active = status === 'open';
  // The status is in the text too, so it doesn't depend on the colour.
  const suffix = active ? '' : `, ${LOCATION_STATUS_LABELS[status].toLowerCase()}`;
  return {
    id,
    label: `${name}, ${radiusKm} km${suffix}`,
    point: { latitude: location.latitude, longitude: location.longitude },
    radiusKm,
    active
  };
}
