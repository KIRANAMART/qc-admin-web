import { z } from 'zod';
import type { MapPoint } from '../types';

const coordinate = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((text) => {
      const value = Number(text);
      return /^\d+(\.\d+)?$/.test(text) && value >= min && value <= max;
    }, 'Enter a point inside India');

/** Typed latitude and longitude inside India, same limits as the backend. */
export const latitude = coordinate(6, 38);
export const longitude = coordinate(68, 98);

/** The point two text fields describe, or null while one of them is empty or wrong. */
export function parsePoint(input: { latitude: string; longitude: string }): MapPoint | null {
  const lat = latitude.safeParse(input.latitude);
  const lng = longitude.safeParse(input.longitude);
  return lat.success && lng.success
    ? { latitude: Number(lat.data), longitude: Number(lng.data) }
    : null;
}

const EARTH_RADIUS_M = 6_371_000;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Metres between two points (haversine). */
export function metresBetween(a: MapPoint, b: MapPoint): number {
  const dLat = radians(b.latitude - a.latitude);
  const dLng = radians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** "430 m", "1.2 km" */
export const formatDistance = (metres: number) =>
  metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(1)} km`;

/** "12.9719, 77.6412": as typed or saved, at most 6 decimals. */
export const formatPoint = (point: MapPoint) =>
  [point.latitude, point.longitude].map((n) => String(Number(n.toFixed(6)))).join(', ');

/** Opens the point in Google Maps; a plain link, no key needed. */
export const googleMapsHref = (point: MapPoint) =>
  `https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`;
