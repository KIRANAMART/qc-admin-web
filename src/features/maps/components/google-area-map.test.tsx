import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GoogleCircleOptions } from '../lib/google-maps-types';
import type { MapArea } from '../types';

const fitBounds = vi.fn();
const circles: { options: GoogleCircleOptions; map: unknown }[] = [];
class FakeMap {
  fitBounds = fitBounds;
  addListener = vi.fn();
}
class FakeCircle {
  record: (typeof circles)[number];
  constructor(options: GoogleCircleOptions) {
    this.record = { options, map: options.map };
    circles.push(this.record);
  }
  setMap(map: unknown) {
    this.record.map = map;
  }
}
class FakeMarker extends HTMLElement {
  map: unknown = null;
  constructor(options?: { title: string }) {
    super();
    if (options) this.title = options.title;
    document.body.append(this);
  }
}
customElements.define('fake-area-marker', FakeMarker);
const importLibrary = async (name: string) =>
  name === 'maps' ? { Map: FakeMap, Circle: FakeCircle } : { AdvancedMarkerElement: FakeMarker };

const areas: MapArea[] = [
  {
    id: 'l1',
    label: 'Jayanagar, 3 km',
    point: { latitude: 12.9255, longitude: 77.5836 },
    radiusKm: 3,
    active: true
  },
  {
    id: 'l2',
    label: 'JP Nagar, 2.5 km, closed',
    point: { latitude: 12.9063, longitude: 77.5857 },
    radiusKm: 2.5,
    active: false
  }
];

describe('GoogleAreaMap', () => {
  let GoogleAreaMap: typeof import('./google-area-map').GoogleAreaMap;
  const onFail = vi.fn();
  const map = (shown: MapArea[]) => (
    <GoogleAreaMap
      label='Delivery areas'
      areas={shown}
      onFail={onFail}
      config={{ browserKey: 'browser-key', mapId: 'my-map' }}
    />
  );

  beforeEach(async () => {
    vi.clearAllMocks();
    circles.length = 0;
    vi.resetModules(); // the loader keeps its state for the whole page
    ({ GoogleAreaMap } = await import('./google-area-map'));
    document.documentElement.style.setProperty('--primary', '#0F7B5F');
    document.documentElement.style.setProperty('--muted-foreground', '#4E5A66');
  });
  afterEach(() => {
    document.querySelectorAll('script, fake-area-marker').forEach((node) => node.remove());
    delete window.google;
  });

  it('draws a circle and a name per area, shows them all, and removes one that is gone', async () => {
    Object.assign(window, { google: { maps: { importLibrary } } });
    const { rerender } = render(map(areas));
    await act(async () => undefined);
    expect(circles.map(({ options }) => [options.radius, options.fillColor])).toEqual([
      [3000, '#0F7B5F'],
      [2500, '#4E5A66']
    ]);
    expect(document.body).toHaveTextContent('JP Nagar, 2.5 km, closed');
    const [bounds] = fitBounds.mock.calls[0]!;
    expect(bounds.north).toBeCloseTo(12.9255 + 3 / 111.32, 4);
    expect(bounds.south).toBeCloseTo(12.9063 - 2.5 / 111.32, 4);

    // The same areas in a new array: the map must not jump back.
    rerender(map([...areas]));
    expect(fitBounds).toHaveBeenCalledTimes(1);
    rerender(map(areas.slice(0, 1)));
    expect(circles[1]!.map).toBeNull();
    expect(fitBounds).toHaveBeenCalledTimes(2);
  });

  it('tells the screen when Google does not load', async () => {
    render(map(areas));
    expect(screen.getByText('Loading map…')).toBeInTheDocument();
    await act(async () => {
      document.querySelector('script[src*="maps.googleapis"]')!.dispatchEvent(new Event('error'));
    });
    expect(onFail).toHaveBeenCalled();
  });
});
