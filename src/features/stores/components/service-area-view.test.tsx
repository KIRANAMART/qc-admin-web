import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MapAdapterProvider } from '@/features/maps/components/map-adapter-provider';
import type { MapAdapter } from '@/features/maps/types';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { storeTabs } from '../lib/tabs';
import {
  allAbilities,
  koramangala,
  neighbour,
  savedRadius,
  savedShape,
  serviceArea,
  store
} from '../test-utils';
import type { StoreAbilities, StoreServiceArea } from '../types';
import { ServiceAreaView } from './service-area-view';

const toastFn = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: toastFn
}));

const PATH = '/stores/s1/service-area';

function backend(
  first: StoreServiceArea,
  put?: (body: unknown) => { status?: number; body?: unknown }
) {
  const state = { view: first };
  const sent = fakeBackend({
    'GET /stores/s1': { body: { data: store() } },
    [`GET ${PATH}`]: () => ({ body: { data: state.view } }),
    [`PUT ${PATH}`]: ({ body }) => {
      if (put) return put(body);
      const { mode, radius_km } = body as { mode: string; radius_km?: number };
      state.view = serviceArea(
        mode === 'radius'
          ? { ...savedRadius(radius_km), version: 5 }
          : { ...savedShape(), version: 5 }
      );
      return { body: { data: state.view } };
    }
  });
  return { state, sent, saves: () => sent.filter(({ method }) => method === 'PUT') };
}

const renderPage = ({
  abilities = {},
  provider = 'fake',
  adapter
}: {
  abilities?: Partial<StoreAbilities>;
  provider?: 'fake' | 'none';
  adapter?: MapAdapter;
} = {}) =>
  renderWithQuery(
    <MapAdapterProvider config={{ provider, addressSearch: false }} adapter={adapter}>
      <ServiceAreaView
        id='s1'
        abilities={{ ...allAbilities, ...abilities }}
        tabs={storeTabs(['*'], ['R1', 'R1-lite'])}
      />
    </MapAdapterProvider>
  );

const radius = () => screen.findByLabelText('Radius in km');
async function typeRadius(km: string) {
  await userEvent.clear(await radius());
  await userEvent.type(await radius(), km);
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => userEvent.click(button(name));
const points = () => screen.queryAllByRole('button', { name: /^Point \d+ of/ });
const tapMap = (clientX: number, clientY: number) =>
  fireEvent.pointerDown(screen.getByTestId('area-map'), { clientX, clientY });

describe('ServiceAreaView (STR-W3.1)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('first visit: 3 km is suggested and saved without a version', async () => {
    const { saves } = backend(serviceArea(null, [], 'setup'));
    renderPage();
    expect(screen.getByRole('status', { name: 'Loading service area' })).toBeInTheDocument();
    // The tabs don't wait for the area.
    expect(screen.getByRole('link', { name: 'Timings' })).toBeInTheDocument();
    expect(await radius()).toHaveValue('3.0');
    expect(screen.getByText(/Suggested: 3 km around the store/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Discard' })).not.toBeInTheDocument();
    await click('Save area');
    await waitFor(() => expect(toastFn.success).toHaveBeenCalledWith('Service area saved'));
    expect(saves()[0]!.body).toEqual({ mode: 'radius', radius_km: 3, version: null });
    // The form starts again from the saved area.
    await waitFor(() => expect(button('Save area')).toBeDisabled());
    expect(screen.getByText(/Saved 2 Nov 2026.* by Ravi Kumar/)).toBeInTheDocument();
  });

  it('Save stays off until something changes; Discard goes back', async () => {
    backend(serviceArea());
    renderPage();
    expect(await radius()).toHaveValue('3.2');
    expect(button('Save area')).toBeDisabled();
    await typeRadius('12');
    expect(screen.getByText('Enter 0.5 to 10 km, in steps of 0.1.')).toBeInTheDocument();
    expect(button('Save area')).toBeDisabled();
    await typeRadius('3.5');
    expect(button('Save area')).toBeEnabled();
    expect(screen.getByText('Saved area')).toBeInTheDocument();
    await click('Discard');
    expect(await radius()).toHaveValue('3.2');
  });

  it('the handle on the map works with the arrow keys', async () => {
    backend(serviceArea());
    renderPage();
    const handle = await screen.findByRole('slider', { name: 'Radius on the map' });
    fireEvent.keyDown(handle, { key: 'ArrowUp' });
    expect(await radius()).toHaveValue('3.3');
    expect(handle).toHaveAttribute('aria-valuenow', '3.3');
  });

  it('an overlap names the store and blocks Save; Trim to fit cuts it off, Undo brings it back', async () => {
    const { saves } = backend(serviceArea(savedRadius(2), [koramangala()]));
    renderPage();
    await typeRadius('4.6');
    expect(screen.getByRole('alert')).toHaveTextContent(
      /Overlaps Koramangala \(BLR-02\)\. \d+\.\d km² is already served by that store/
    );
    expect(button('Save area')).toBeDisabled();
    await click('Trim to fit');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Overlap removed. Check the shape, then save.')).toBeInTheDocument();
    expect(points().length).toBeGreaterThan(5);
    await click('Undo');
    expect(await radius()).toHaveValue('4.6');
    await click('Trim to fit');
    await click('Save area');
    // Still an open store that loses nothing: no question.
    await waitFor(() => expect(saves()).toHaveLength(1));
    expect(saves()[0]!.body).toMatchObject({ mode: 'shape', version: 4 });
  });

  it('a store inside another area can not trim', async () => {
    const around = neighbour(savedRadius(4).points);
    backend(serviceArea(null, [around], 'setup'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This store is inside the area of Koramangala (BLR-02). Change that area first.'
    );
    expect(screen.queryByRole('button', { name: 'Trim to fit' })).not.toBeInTheDocument();
  });

  it('draws a shape on the map, closes it, and shows crossing lines', async () => {
    backend(serviceArea(null, [], 'setup'));
    renderPage();
    await radius();
    await click('Draw shape');
    expect(points()).toHaveLength(12);
    await click('Clear');
    expect(screen.getByText('0 points placed.')).toBeInTheDocument();
    // Pixels from the store in the middle.
    tapMap(-100, -100);
    tapMap(100, -100);
    expect(screen.queryByRole('button', { name: 'Close the shape' })).not.toBeInTheDocument();
    tapMap(-100, 100);
    tapMap(100, 100);
    expect(button('Save area')).toBeDisabled();
    fireEvent.pointerDown(button('Close the shape'));
    expect(await screen.findByRole('alert')).toHaveTextContent('The lines cross each other.');
    expect(button('Save area')).toBeDisabled();
    await click('Undo');
    await click('Undo');
    await click('Undo');
    tapMap(100, 100);
    tapMap(-100, 100);
    fireEvent.pointerDown(button('Close the shape'));
    expect(points()).toHaveLength(4);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(button('Save area')).toBeEnabled();
  });

  it('points move, are added on an edge and removed by keyboard', async () => {
    const { saves } = backend(serviceArea(savedShape()));
    renderPage();
    const first = await screen.findByRole('button', { name: 'Point 1 of 4' });
    expect(button('Remove point')).toBeDisabled();
    act(() => first.focus());
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(button('Save area')).toBeEnabled();
    fireEvent.pointerDown(screen.getByTestId('side-2'), { clientX: 300, clientY: 0 });
    expect(points()).toHaveLength(5);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Point 1 of 5' }), { key: 'Delete' });
    expect(points()).toHaveLength(4);
    expect(saves()).toHaveLength(0);
  });

  it('Escape while drawing goes back to the saved area', async () => {
    backend(serviceArea(savedShape()));
    renderPage();
    await screen.findByRole('button', { name: 'Point 1 of 4' });
    await click('Clear');
    tapMap(50, 50);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(points()).toHaveLength(4);
  });

  it('going back to Radius asks before a drawn shape is lost', async () => {
    backend(serviceArea(savedShape()));
    renderPage();
    await screen.findByRole('button', { name: 'Point 1 of 4' });
    await click('Radius');
    expect(await screen.findByRole('dialog')).toHaveTextContent('Go back to a radius?');
    await click('Use a radius');
    expect(await radius()).toHaveValue('3.0');
    // A circle that was only turned into points comes back without a question.
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await click('Draw shape');
    await click('Radius');
    expect(await radius()).toHaveValue('3.0');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('a smaller area of an open store asks first', async () => {
    const { saves } = backend(serviceArea());
    renderPage();
    await typeRadius('2.4');
    await click('Save area');
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(/About 1\d\.\d km² of the saved area will be outside/);
    expect(saves()).toHaveLength(0);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save smaller area' }));
    await waitFor(() => expect(toastFn.success).toHaveBeenCalled());
    expect(saves()[0]!.body).toEqual({ mode: 'radius', radius_km: 2.4, version: 4 });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('a closed store with a smaller area saves without a question', async () => {
    const { saves } = backend(serviceArea(savedRadius(), [], 'closed'));
    renderPage();
    await typeRadius('2.4');
    await click('Save area');
    await waitFor(() => expect(saves()).toHaveLength(1));
  });

  it('an overlap only the backend knows: message, areas loaded again, drawing kept', async () => {
    const { state } = backend(serviceArea(savedRadius(2)), () => {
      state.view = serviceArea(savedRadius(2), [koramangala()]);
      return {
        status: 409,
        body: { code: 'SERVICE_AREA_OVERLAP', detail: 'Overlaps Koramangala (BLR-02).' }
      };
    });
    renderPage();
    await typeRadius('4');
    await click('Save area');
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(/km² is already served by that store/)
    );
    expect(await radius()).toHaveValue('4');
    expect(button('Trim to fit')).toBeInTheDocument();
  });

  it('changed by someone else: the message offers Reload', async () => {
    const { state } = backend(serviceArea(), () => {
      state.view = serviceArea({ ...savedRadius(5), version: 9 });
      return { status: 409, body: { code: 'SERVICE_AREA_VERSION_CONFLICT', detail: 'x' } };
    });
    renderPage();
    await typeRadius('4');
    await click('Save area');
    expect(await screen.findByText(/This area was updated by someone else/)).toBeInTheDocument();
    expect(await radius()).toHaveValue('4');
    await click('Reload');
    await waitFor(async () => expect(await radius()).toHaveValue('5.0'));
  });

  it('wrong points from the backend are shown; a 5xx keeps the drawing', async () => {
    let answer: { status: number; body: object } = {
      status: 400,
      body: { code: 'VALIDATION_FAILED', errors: [{ field: 'points', message: 'Too odd.' }] }
    };
    backend(serviceArea(), () => answer);
    renderPage();
    await typeRadius('4');
    await click('Save area');
    expect(await screen.findByText('Too odd.')).toBeInTheDocument();
    answer = { status: 500, body: { detail: 'Boom', request_id: 'req_9' } };
    await click('Save area');
    await waitFor(() =>
      expect(toastFn.error).toHaveBeenCalledWith(
        'Boom',
        expect.objectContaining({ description: 'Request id: req_9' })
      )
    );
    expect(await radius()).toHaveValue('4');
  });

  it('a store that moved can save the same radius around the new pin', async () => {
    backend(serviceArea({ ...savedRadius(), store_moved: true }));
    renderPage();
    expect(await screen.findByText(/The store moved after this area was saved/)).toBeVisible();
    expect(button('Save area')).toBeEnabled();
  });

  it('without a map the radius still works and overlaps are still checked', async () => {
    backend(serviceArea(savedRadius(2), [koramangala()]));
    renderPage({ provider: 'none' });
    expect(await screen.findByText('No map here yet')).toBeInTheDocument();
    expect(button('Draw shape')).toBeDisabled();
    await typeRadius('4.6');
    expect(screen.getByRole('alert')).toHaveTextContent(/Make the area smaller\.$/);
    expect(screen.queryByRole('button', { name: 'Trim to fit' })).not.toBeInTheDocument();
    await typeRadius('2.2');
    expect(button('Save area')).toBeEnabled();
  });

  it('a map that fails to load can be tried again', async () => {
    backend(serviceArea());
    const adapter: MapAdapter = {
      PinMap: () => null,
      AreaMap: () => null,
      AreaEditorMap: ({ onFail }) => (
        <button type='button' onClick={onFail}>
          break map
        </button>
      )
    };
    renderPage({ adapter });
    await userEvent.click(await screen.findByRole('button', { name: 'break map' }));
    expect(screen.getByText("The map didn't load")).toBeInTheDocument();
    await click('Try again');
    expect(button('break map')).toBeInTheDocument();
  });

  it('leaving with changes asks first', async () => {
    const confirm = vi.fn(() => false);
    vi.stubGlobal('confirm', confirm);
    backend(serviceArea());
    renderPage();
    await radius();
    const tab = screen.getByRole('link', { name: 'Timings' });
    tab.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(tab);
    expect(confirm).not.toHaveBeenCalled();
    await typeRadius('4');
    fireEvent.click(tab);
    expect(confirm).toHaveBeenCalledWith('Discard changes?');
  });

  it('view only: the facts, no tools and no Save', async () => {
    backend(serviceArea());
    renderPage({ abilities: { canEditArea: false } });
    expect(await screen.findByText('Radius, 3.2 km')).toBeInTheDocument();
    expect(screen.getByText('32.1 km²')).toBeInTheDocument();
    expect(screen.getByText('You can view this area but not change it.')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('5xx offers Retry, 404 shows Store not found', async () => {
    fakeBackend({ [`GET ${PATH}`]: { status: 500 } });
    const { unmount } = renderPage();
    expect(await screen.findByText(/Couldn't load the service area\. Request id/)).toBeVisible();
    expect(button('Retry')).toBeInTheDocument();
    unmount();
    fakeBackend({});
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Store not found' })).toBeInTheDocument();
  });
});
