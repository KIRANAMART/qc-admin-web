import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { circlePoints } from '../lib/area-geometry';
import type { LatLngLiteral } from '../lib/google-maps-types';
import type { AreaEditorMapProps, AreaTool } from '../types';

type ClickListener = (event: { latLng: { toJSON(): LatLngLiteral } | null }) => void;

/** Stand-in for Google's library: a flat map of 100 000 pixels per degree. */
class FakeMap {
  static last: FakeMap;
  click: ClickListener = () => undefined;
  pixelsPerDegree = 100_000;
  overlay: FakeOverlay | null = null;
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
class FakeOverlay {
  static preventMapHitsAndGesturesFrom = vi.fn();
  map: FakeMap | null = null;
  onAdd = () => undefined;
  draw = () => undefined;
  onRemove = () => undefined;
  setMap(map: FakeMap | null) {
    this.map = map;
    if (!map) return this.onRemove();
    map.overlay = this;
    this.onAdd();
    this.draw();
  }
  getPanes = () => ({ overlayMouseTarget: this.map!.element });
  getProjection = () => ({
    fromLatLngToDivPixel: ({ lat, lng }: LatLngLiteral) => ({
      x: lng * this.map!.pixelsPerDegree,
      y: -lat * this.map!.pixelsPerDegree
    })
  });
}
const importLibrary = async (name: string) =>
  name === 'maps' ? { Map: FakeMap, OverlayView: FakeOverlay } : { AdvancedMarkerElement: vi.fn() };

const pin = { latitude: 0, longitude: 0 };
const radius = (over = {}): AreaTool => ({
  kind: 'radius',
  radiusKm: 3,
  min: 0.5,
  max: 10,
  step: 0.1,
  onChange: vi.fn(),
  ...over
});
const props = (over: Partial<AreaEditorMapProps> = {}): AreaEditorMapProps => ({
  label: 'Service area',
  pin,
  area: circlePoints(pin, 3),
  savedArea: null,
  others: [],
  overlaps: [],
  invalid: false,
  tool: radius(),
  onFail: vi.fn(),
  ...over
});

describe('GoogleAreaEditorMap', () => {
  let GoogleAreaEditorMap: typeof import('./google-area-editor-map').GoogleAreaEditorMap;
  const show = (p: AreaEditorMapProps) => (
    <GoogleAreaEditorMap {...p} config={{ browserKey: 'browser-key', mapId: 'my-map' }} />
  );
  async function open(p: AreaEditorMapProps) {
    const view = render(show(p));
    await act(async () => {
      Object.assign(window, { google: { maps: { importLibrary } } });
      window.qcGoogleMapsReady?.();
    });
    return view;
  }

  beforeEach(async () => {
    vi.resetModules(); // the loader keeps its state for the whole page
    ({ GoogleAreaEditorMap } = await import('./google-area-editor-map'));
  });
  afterEach(() => {
    document.querySelector('script[src*="maps.googleapis"]')?.remove();
    delete window.google;
  });

  it('opens on the store, close enough to see the whole area', async () => {
    render(show(props()));
    expect(screen.getByRole('status')).toHaveTextContent('Loading map…');
    await act(async () => {
      Object.assign(window, { google: { maps: { importLibrary } } });
      window.qcGoogleMapsReady?.();
    });
    expect(FakeMap.last.options.mapId).toBe('my-map');
    expect(FakeMap.last.setCenter).toHaveBeenCalledExactlyOnceWith({ lat: 0, lng: 0 });
    expect(FakeMap.last.setZoom).toHaveBeenCalledExactlyOnceWith(13);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('the handle works by drag and by key, and the map under it gets nothing', async () => {
    const tool = radius();
    await open(props({ tool }));
    const handle = screen.getByRole('slider', { name: 'Radius on the map' });
    fireEvent.keyDown(handle, { key: 'ArrowUp' });
    expect(tool).toHaveProperty('onChange', expect.any(Function));
    const { onChange } = tool as Extract<AreaTool, { kind: 'radius' }>;
    expect(onChange).toHaveBeenLastCalledWith(3.1);
    fireEvent.pointerDown(handle);
    // One pixel is 1.11 metres on this map.
    fireEvent.pointerMove(handle, { clientX: 3000, clientY: 0, buttons: 1 });
    expect(vi.mocked(onChange).mock.lastCall![0]).toBeCloseTo(3.34, 1);
    fireEvent.pointerUp(handle);
    fireEvent.pointerMove(handle, { clientX: 100, clientY: 0, buttons: 1 });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(FakeOverlay.preventMapHitsAndGesturesFrom).toHaveBeenCalled();
  });

  it('a click on the map adds a corner only while drawing', async () => {
    const onAdd = vi.fn();
    const { rerender } = await open(props());
    const latLng = { toJSON: () => ({ lat: 0.01, lng: 0.02 }) };
    act(() => FakeMap.last.click({ latLng }));
    rerender(
      show(props({ area: null, tool: { kind: 'draw', points: [], onAdd, onClose: vi.fn() } }))
    );
    act(() => FakeMap.last.click({ latLng }));
    expect(onAdd).toHaveBeenCalledOnce();
    expect(onAdd.mock.lastCall![0]).toEqual({ latitude: 0.01, longitude: 0.02 });
  });

  it('draws again after a zoom, and zooms out for an area that does not fit', async () => {
    const { rerender } = await open(props());
    const handle = () => Number(screen.getByRole('slider').getAttribute('cx'));
    const before = handle();
    act(() => {
      FakeMap.last.pixelsPerDegree /= 2;
      FakeMap.last.overlay!.draw();
    });
    expect(handle()).toBeCloseTo(before / 2, 1);
    rerender(show(props({ area: circlePoints(pin, 2), tool: radius({ radiusKm: 2 }) })));
    expect(FakeMap.last.setZoom).toHaveBeenCalledOnce();
    rerender(show(props({ area: circlePoints(pin, 9), tool: radius({ radiusKm: 9 }) })));
    expect(FakeMap.last.setZoom).toHaveBeenLastCalledWith(11);
  });

  it('shows other areas without handles when it is view only, and cleans up', async () => {
    const others = [{ id: 'o', label: 'BLR-02', points: circlePoints(pin, 1) }];
    const { unmount } = await open(props({ tool: null, others }));
    expect(screen.getByRole('img', { name: 'Service area' })).toBeInTheDocument();
    expect(screen.getByText('BLR-02')).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    unmount();
    expect(FakeMap.last.element.querySelector('svg')).toBeNull();
  });

  it('a refused key falls back to the typed radius', async () => {
    const p = props();
    await open(p);
    act(() => window.gm_authFailure?.());
    expect(p.onFail).toHaveBeenCalledOnce();
  });
});
