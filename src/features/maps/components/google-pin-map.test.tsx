import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LatLngLiteral } from '../lib/google-maps-types';
import type { PinMapProps } from '../types';

type ClickListener = (event: { latLng: { toJSON(): LatLngLiteral } | null }) => void;

/** Stand-in for Google's library: records what our map asks for. */
class FakeMap {
  static last: FakeMap;
  click: ClickListener = () => undefined;
  setCenter = vi.fn();
  setZoom = vi.fn();
  constructor(
    readonly element: HTMLElement,
    readonly options: { mapId: string }
  ) {
    FakeMap.last = this;
  }
  addListener(_event: 'click', listener: ClickListener) {
    this.click = listener;
  }
}
class FakeMarker extends HTMLElement {
  position: LatLngLiteral | null = null;
  gmpDraggable = false;
  constructor(options?: { map: FakeMap; position: LatLngLiteral; title: string }) {
    super();
    if (!options) return;
    const { map, ...rest } = options;
    Object.assign(this, rest);
    map.element.append(this);
  }
  set map(map: FakeMap | null) {
    if (!map) this.remove();
  }
}
customElements.define('gmp-advanced-marker', FakeMarker);

const importLibrary = async (name: string) =>
  name === 'maps' ? { Map: FakeMap } : { AdvancedMarkerElement: FakeMarker };
const script = () => document.querySelector<HTMLScriptElement>('script[src*="maps.googleapis"]');

const bengaluru = { latitude: 12.9716, longitude: 77.5946 };
const door = { latitude: 12.9719, longitude: 77.6412 };
const props = (over: Partial<PinMapProps> = {}): PinMapProps => ({
  label: 'Map pin',
  pin: null,
  centre: bengaluru,
  onMove: vi.fn(),
  onFail: vi.fn(),
  ...over
});

describe('GooglePinMap', () => {
  let GooglePinMap: typeof import('./google-pin-map').GooglePinMap;
  const show = (p: PinMapProps) => (
    <GooglePinMap {...p} config={{ browserKey: 'browser-key', mapId: 'my-map' }} />
  );
  const load = () =>
    act(async () => {
      Object.assign(window, { google: { maps: { importLibrary } } });
      window.qcGoogleMapsReady?.();
    });
  const marker = (title: string) =>
    [...document.querySelectorAll<FakeMarker>('gmp-advanced-marker')].find(
      (m) => m.title === title
    );

  beforeEach(async () => {
    vi.resetModules(); // the loader keeps its state for the whole page
    ({ GooglePinMap } = await import('./google-pin-map'));
  });
  afterEach(() => {
    script()?.remove();
    delete window.google;
    vi.useRealTimers();
  });

  it('loads the script once with the browser key and opens at the city', async () => {
    render(
      <>
        {show(props())}
        {show(props())}
      </>
    );
    expect(document.querySelectorAll('script[src*="maps.googleapis"]')).toHaveLength(1);
    expect(new URL(script()!.src).searchParams.get('key')).toBe('browser-key');
    expect(screen.getAllByText('Loading map…')).toHaveLength(2);
    await load();
    expect(FakeMap.last.options.mapId).toBe('my-map');
    expect(FakeMap.last.setCenter).toHaveBeenLastCalledWith({ lat: 12.9716, lng: 77.5946 });
    expect(screen.getAllByText('Tap the map to place the pin')).toHaveLength(2);
  });

  it('a click, a drag and the arrow keys report the new point', async () => {
    const p = props({ pin: door });
    render(show(p));
    await load();
    act(() => FakeMap.last.click({ latLng: { toJSON: () => ({ lat: 12.97123456, lng: 77.6 }) } }));
    expect(p.onMove).toHaveBeenLastCalledWith({ latitude: 12.971235, longitude: 77.6 });

    const pin = marker('Pin')!;
    pin.position = { lat: 12.98, lng: 77.61 };
    fireEvent(pin, new Event('gmp-dragend'));
    expect(p.onMove).toHaveBeenLastCalledWith({ latitude: 12.98, longitude: 77.61 });

    fireEvent.keyDown(pin, { key: 'ArrowUp' });
    expect(p.onMove).toHaveBeenLastCalledWith({ latitude: 12.97199, longitude: 77.6412 });
    // Google's own keyboard dragging is running: the arrows are not ours.
    pin.setAttribute('aria-grabbed', 'true');
    fireEvent.keyDown(pin, { key: 'ArrowUp' });
    expect(p.onMove).toHaveBeenCalledTimes(3);
  });

  it('follows a pin set elsewhere, but stays where it is for its own', async () => {
    const p = props({ pin: door });
    const { rerender } = render(show(p));
    await load();
    const { setCenter } = FakeMap.last;
    setCenter.mockClear();
    act(() => FakeMap.last.click({ latLng: { toJSON: () => ({ lat: 12.98, lng: 77.6 }) } }));
    rerender(show({ ...p, pin: { latitude: 12.98, longitude: 77.6 }, previousPin: door }));
    expect(setCenter).not.toHaveBeenCalled();
    expect(marker('Pin')!.position).toEqual({ lat: 12.98, lng: 77.6 });
    expect(marker('Old pin')!.position).toEqual({ lat: 12.9719, lng: 77.6412 });

    rerender(show({ ...p, pin: { latitude: 13, longitude: 77.7 } }));
    expect(setCenter).toHaveBeenCalledWith({ lat: 13, lng: 77.7 });
    expect(marker('Old pin')).toBeUndefined();
  });

  it('without a city a click does nothing; a read-only pin can not be dragged', async () => {
    const p = props({ centre: null });
    const { unmount } = render(show(p));
    await load();
    expect(screen.getByText('Pick a city first')).toBeInTheDocument();
    act(() => FakeMap.last.click({ latLng: { toJSON: () => ({ lat: 20, lng: 78 }) } }));
    expect(p.onMove).not.toHaveBeenCalled();
    unmount();

    render(show(props({ pin: door, centre: null, onMove: undefined })));
    await waitFor(() => expect(marker('Pin')).toBeDefined());
    expect(marker('Pin')!.gmpDraggable).toBe(false);
  });

  it('a script that does not load fails, and the next try asks again', async () => {
    const p = props();
    const { unmount } = render(show(p));
    const first = script()!;
    await act(async () => void first.dispatchEvent(new Event('error')));
    expect(p.onFail).toHaveBeenCalledOnce();
    unmount();
    render(show(props()));
    expect(script()).not.toBe(first);
    await load();
    expect(screen.queryByText('Loading map…')).not.toBeInTheDocument();
  });

  it('gives up after 15 seconds without an answer', async () => {
    vi.useFakeTimers();
    const p = props();
    render(show(p));
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(p.onFail).toHaveBeenCalledOnce();
  });

  it('a key refused after the map is drawn also fails, and is not asked again', async () => {
    const p = props({ pin: door });
    const { unmount } = render(show(p));
    await load();
    act(() => window.gm_authFailure?.());
    expect(p.onFail).toHaveBeenCalledOnce();
    unmount();
    const again = props();
    render(show(again));
    await waitFor(() => expect(again.onFail).toHaveBeenCalledOnce());
  });
});
