import { describe, expect, it } from 'vitest';
import {
  formatDistance,
  formatPoint,
  googleMapsHref,
  latitude,
  metresBetween,
  parsePoint
} from './coordinates';
import { toOffset, toPoint } from './fake-projection';
import { mapProviderName } from './provider';

const indiranagar = { latitude: 12.9719, longitude: 77.6412 };

describe('coordinates (KAN-264)', () => {
  it('reads typed numbers inside India only', () => {
    expect(parsePoint({ latitude: ' 12.9719 ', longitude: '77.6412' })).toEqual(indiranagar);
    expect(parsePoint({ latitude: '', longitude: '77.6412' })).toBeNull();
    expect(parsePoint({ latitude: '51.5', longitude: '0.12' })).toBeNull();
    for (const wrong of ['1e1', '-12', '12,97', 'abc']) {
      expect(latitude.safeParse(wrong).success).toBe(false);
    }
  });

  it('measures and writes distances', () => {
    // One degree of latitude is about 111 km.
    expect(metresBetween(indiranagar, { ...indiranagar, latitude: 13.9719 })).toBeCloseTo(
      111_195,
      -2
    );
    expect(metresBetween(indiranagar, indiranagar)).toBe(0);
    expect(formatDistance(429.6)).toBe('430 m');
    expect(formatDistance(1234)).toBe('1.2 km');
  });

  it('writes a point and its Google Maps link', () => {
    expect(formatPoint({ latitude: 12.97190001, longitude: 77.5 })).toBe('12.9719, 77.5');
    expect(googleMapsHref(indiranagar)).toContain('query=12.9719,77.6412');
  });

  it('the fake map turns pixels into points and back', () => {
    const point = toPoint(indiranagar, { x: 40, y: -20 });
    // 40 px right and 20 px up at 5 m per pixel.
    expect(metresBetween(indiranagar, point)).toBeCloseTo(Math.hypot(200, 100), -1);
    const back = toOffset(indiranagar, point);
    expect(back.x).toBeCloseTo(40, 0);
    expect(back.y).toBeCloseTo(-20, 0);
  });

  it('never uses the fake map in production', () => {
    expect(mapProviderName({ MAP_PROVIDER: 'fake', APP_ENV: 'local' })).toBe('fake');
    expect(mapProviderName({ MAP_PROVIDER: 'fake', APP_ENV: 'production' })).toBe('none');
    expect(mapProviderName({})).toBe('none');
  });
});
