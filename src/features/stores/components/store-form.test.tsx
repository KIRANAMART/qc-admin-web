import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cityPage } from '@/features/cities/test-utils';
import { MapAdapterProvider } from '@/features/maps/components/map-adapter-provider';
import type { MapAdapter } from '@/features/maps/types';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { bengaluru, pune, store, storePage, storeRow } from '../test-utils';
import type { Store } from '../types';
import { StoreCreate } from './store-create';
import { StoreEdit } from './store-edit';
import { StoreForm } from './store-form';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
const toastFn = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: toastFn
}));

// The city search (cmdk) uses two browser features jsdom doesn't have.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => undefined;
});

const both = [bengaluru, pune];
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const type = (label: RegExp, text: string) => userEvent.type(screen.getByLabelText(label), text);
const map = () => screen.getByRole('button', { name: /^Map pin/ });
const withFakeMap = (ui: ReactElement) => (
  <MapAdapterProvider config={{ provider: 'fake', addressSearch: true }}>{ui}</MapAdapterProvider>
);
const problem = (status: number, code: string, detail: string) => ({
  status,
  body: { status, code, detail }
});
const editForm = (over: Partial<Store> = {}) => (
  <StoreForm store={store(over)} cities={both} onReload={vi.fn()} />
);

async function pickCity(name: string) {
  await userEvent.click(screen.getByRole('combobox', { name: /City/ }));
  await userEvent.click(await screen.findByRole('option', { name }));
}

async function fillAllButPin() {
  await type(/Store name/, 'Whitefield');
  await pickCity('Bengaluru');
  await type(/Building and street/, 'No. 14, ITPL Main Road');
  await type(/^Area/, 'Whitefield');
  await type(/Pincode/, '560066');
  await type(/Contact person/, 'Asha Menon');
  await type(/^Phone/, '9800000007');
}

describe('StoreForm create (STR-W2.2)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('checks on submit, focuses the first wrong field and sends nothing', async () => {
    const sent = fakeBackend({});
    renderWithQuery(withFakeMap(<StoreForm cities={both} cityLocked={false} />));
    await click('Create store');
    const messages = await waitFor(() => {
      const all = screen.getAllByRole('alert').map((el) => el.textContent);
      expect(all).toContain('Pick a city');
      return all;
    });
    expect(messages).toEqual(
      expect.arrayContaining([
        'Enter 2 to 60 letters',
        'Enter the building and street',
        'Enter the area',
        'Use 6 digits',
        'Place the pin on the map',
        'Enter a name',
        'Enter a 10 digit mobile'
      ])
    );
    await waitFor(() => expect(screen.getByLabelText(/Store name/)).toHaveFocus());
    expect(sent).toHaveLength(0);
  });

  it('places the pin on the map, sends the store and opens its page', async () => {
    const created = store({ id: 's7', code: 'BLR-07', name: 'Whitefield', status: 'setup' });
    const sent = fakeBackend({ 'POST /stores': { status: 201, body: { data: created } } });
    renderWithQuery(withFakeMap(<StoreForm cities={both} cityLocked={false} />));
    await fillAllButPin();
    // The map opens at the city centre; jsdom has no layout, so 0,0 is the middle.
    fireEvent.pointerDown(map(), { clientX: 0, clientY: 0 });
    expect(screen.getByText(/12\.9716, 77\.5946/)).toBeInTheDocument();
    // Arrow keys move it by 10 metres.
    fireEvent.keyDown(map(), { key: 'ArrowUp' });
    expect(screen.getByText(/12\.97169, 77\.5946/)).toBeInTheDocument();
    await click('Create store');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/dashboard/stores/s7'));
    expect(sent[0]!.body).toEqual({
      name: 'Whitefield',
      city_id: 'blr',
      type: 'company',
      franchise_partner: null,
      building_street: 'No. 14, ITPL Main Road',
      area: 'Whitefield',
      pincode: '560066',
      landmark: null,
      latitude: 12.97169,
      longitude: 77.5946,
      contact_name: 'Asha Menon',
      contact_phone: '+919800000007',
      contact_email: null
    });
    expect(toastFn.success).toHaveBeenCalledWith('Whitefield added as BLR-07');
  });

  it('without a map provider the location is typed, and 50 km is checked', async () => {
    fakeBackend({});
    renderWithQuery(<StoreForm cities={both} cityLocked={false} />);
    expect(screen.queryByRole('button', { name: /^Map pin/ })).not.toBeInTheDocument();
    await pickCity('Bengaluru');
    await type(/Latitude/, '13.6288');
    await type(/Longitude/, '79.4192');
    expect(screen.getByRole('link', { name: /Google Maps/ })).toBeInTheDocument();
    await click('Create store');
    expect(
      await screen.findByText('Pin is more than 50 km from the city centre')
    ).toBeInTheDocument();
  });

  it('a map that fails to load falls back to typing, with try again', async () => {
    let broken = true;
    const adapter: MapAdapter = {
      PinMap: ({ onFail }) => (
        <button type='button' onClick={onFail}>
          {broken ? 'break map' : 'map works'}
        </button>
      ),
      AreaMap: () => null,
      AreaEditorMap: () => null
    };
    renderWithQuery(
      <MapAdapterProvider adapter={adapter}>
        <StoreForm cities={both} cityLocked={false} />
      </MapAdapterProvider>
    );
    await click('break map');
    expect(screen.getByRole('alert')).toHaveTextContent("The map didn't load.");
    expect(screen.getByLabelText(/Latitude/)).toBeInTheDocument();
    broken = false;
    await click('try again');
    expect(screen.getByRole('button', { name: 'map works' })).toBeInTheDocument();
  });

  it('a found address moves the pin and fills area and pincode', async () => {
    const place = {
      id: 'p1',
      address: 'ITPL Main Rd, Whitefield, Bengaluru',
      point: { latitude: 12.9698, longitude: 77.75 },
      area: 'Whitefield',
      pincode: '560066'
    };
    let answer = Response.json({ data: [place] });
    const asked = vi.fn(async (_url: string) => answer);
    vi.stubGlobal('fetch', asked);
    renderWithQuery(withFakeMap(<StoreForm cities={both} cityLocked={false} />));
    await pickCity('Bengaluru');
    await type(/Search address/, 'it');
    await click('Search');
    expect(screen.getByText('Enter at least 3 letters')).toBeInTheDocument();
    // Enter searches and does not save the store.
    await type(/Search address/, 'pl{Enter}');
    await userEvent.click(await screen.findByRole('button', { name: place.address }));
    expect(asked).toHaveBeenCalledExactlyOnceWith(
      '/api/maps/address-search?q=itpl&lat=12.9716&lng=77.5946'
    );
    expect(screen.getByText(/12\.9698, 77\.75/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Area/)).toHaveValue('Whitefield');
    expect(screen.getByLabelText(/Pincode/)).toHaveValue('560066');
    expect(screen.queryByRole('list', { name: 'Addresses found' })).not.toBeInTheDocument();

    answer = Response.json({ data: [] });
    await click('Search');
    expect(await screen.findByText(/No address found/)).toBeInTheDocument();
    answer = Response.json(
      { code: 'ADDRESS_SEARCH_UNAVAILABLE', detail: 'Place the pin by hand.' },
      { status: 502 }
    );
    await click('Search');
    expect(await screen.findByText('Place the pin by hand.')).toBeInTheDocument();
    // The pin stays where it was.
    expect(screen.getByText(/12\.9698, 77\.75/)).toBeInTheDocument();
  });

  it('franchise needs a partner; going back to company hides it', async () => {
    renderWithQuery(<StoreForm cities={both} cityLocked={false} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Franchise' }));
    await click('Create store');
    expect(await screen.findByText('Enter the legal name of the partner')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Company' }));
    expect(screen.queryByLabelText(/Franchise partner/)).not.toBeInTheDocument();
  });

  it('a taken name links to that store and keeps what was typed', async () => {
    fakeBackend({
      'GET /stores': { body: storePage([storeRow({ name: 'Whitefield' })]) },
      'POST /stores': {
        status: 400,
        body: {
          code: 'VALIDATION_FAILED',
          errors: [
            { field: 'name', message: 'Bengaluru already has a store called Whitefield (BLR-01).' }
          ]
        }
      }
    });
    renderWithQuery(withFakeMap(<StoreForm cities={both} cityLocked={false} />));
    await fillAllButPin();
    fireEvent.pointerDown(map(), { clientX: 0, clientY: 0 });
    await click('Create store');
    expect(await screen.findByText(/already has a store called Whitefield/)).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Open BLR-01' })).toHaveAttribute(
      'href',
      '/dashboard/stores/s1'
    );
    expect(screen.getByLabelText(/Pincode/)).toHaveValue('560066');
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('StoreCreate', () => {
  afterEach(() => vi.unstubAllGlobals());

  it("a city head's only city is filled and locked", async () => {
    fakeBackend({ 'GET /stores/cities': { body: cityPage([bengaluru]) } });
    renderWithQuery(<StoreCreate allCities={false} canAddCity={false} />);
    expect(screen.getByRole('status', { name: 'Loading cities' })).toBeInTheDocument();
    const field = await screen.findByRole('combobox', { name: /City/ });
    expect(field).toHaveTextContent('Bengaluru');
    expect(field).toBeDisabled();
  });

  it('a city head with two cities chooses', async () => {
    fakeBackend({ 'GET /stores/cities': { body: cityPage(both) } });
    renderWithQuery(<StoreCreate allCities={false} canAddCity={false} />);
    expect(await screen.findByRole('combobox', { name: /City/ })).toBeEnabled();
  });

  it('without any city it asks to add one first', async () => {
    fakeBackend({ 'GET /stores/cities': { body: cityPage([]) } });
    renderWithQuery(<StoreCreate allCities canAddCity />);
    expect(await screen.findByRole('link', { name: 'Add a city' })).toHaveAttribute(
      'href',
      '/dashboard/stores/cities/new'
    );
  });
});

describe('StoreForm edit (STR-W2.2)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('locks the city, and Save is off until something changes', async () => {
    const sent = fakeBackend({ 'PATCH /stores/s1': { body: { data: store() } } });
    renderWithQuery(editForm());
    expect(screen.getByRole('combobox', { name: /City/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    await type(/Landmark/, 'Near metro');
    await click('Save changes');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/dashboard/stores/s1'));
    expect(sent[0]!.body).toMatchObject({ landmark: 'Near metro', version: 3 });
    expect(toastFn.success).toHaveBeenCalledWith('Changes saved');
  });

  it('a pin moved more than 100 m asks first; Cancel sends nothing', async () => {
    const sent = fakeBackend({ 'PATCH /stores/s1': { body: { data: store() } } });
    renderWithQuery(withFakeMap(editForm()));
    // 86 px at 5 m per pixel
    fireEvent.pointerDown(map(), { clientX: 86, clientY: 0 });
    expect(screen.getByText('Old pin')).toBeInTheDocument();
    await click('Save changes');
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('The new pin is 430 m from the old one');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(sent).toHaveLength(0);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await click('Save changes');
    await userEvent.click(await screen.findByRole('button', { name: 'Move store' }));
    await waitFor(() => expect(router.push).toHaveBeenCalled());
    expect(sent).toHaveLength(1);
  });

  it('a small move, or a store without a service area, saves without a question', async () => {
    const sent = fakeBackend({ 'PATCH /stores/s1': { body: { data: store() } } });
    const first = renderWithQuery(withFakeMap(editForm()));
    fireEvent.pointerDown(map(), { clientX: 10, clientY: 0 });
    await click('Save changes');
    await waitFor(() => expect(sent).toHaveLength(1));
    first.unmount();
    renderWithQuery(withFakeMap(editForm({ setup: { service_area: false, timings: true } })));
    fireEvent.pointerDown(map(), { clientX: 86, clientY: 0 });
    await click('Save changes');
    await waitFor(() => expect(sent).toHaveLength(2));
  });

  it('5xx toasts with the request id and keeps the form', async () => {
    fakeBackend({ 'PATCH /stores/s1': problem(500, 'SERVER_ERROR', 'Server error') });
    renderWithQuery(editForm());
    await type(/Store name/, ' East');
    await click('Save changes');
    await waitFor(() =>
      expect(toastFn.error).toHaveBeenCalledWith(
        'Server error',
        expect.objectContaining({ description: 'Request id: req_test' })
      )
    );
    expect(screen.getByLabelText(/Store name/)).toHaveValue('Indiranagar East');
  });

  it('Cancel asks before throwing away changes', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderWithQuery(editForm());
    await type(/Store name/, 'x');
    await click('Cancel');
    expect(confirm).toHaveBeenCalledWith('Discard changes?');
    expect(router.push).not.toHaveBeenCalled();
    confirm.mockRestore();
  });
});

describe('StoreEdit', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('changed by someone else: Reload shows and saves the new version', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    let current = store();
    const sent = fakeBackend({
      'GET /stores/s1': () => ({ body: { data: current } }),
      'PATCH /stores/s1': (req) =>
        (req.body as { version: number }).version === current.version
          ? { body: { data: current } }
          : problem(409, 'STORE_VERSION_CONFLICT', 'Changed')
    });
    renderWithQuery(<StoreEdit id='s1' canListCities={false} />);
    await userEvent.type(await screen.findByLabelText(/Store name/), 'x');
    // Without the right to list cities the store still shows its own.
    expect(screen.getByRole('combobox', { name: /City/ })).toHaveTextContent('Bengaluru');
    current = store({ name: 'Indira Nagar', version: 4 });
    await click('Save changes');
    expect(await screen.findByText(/updated by someone else/)).toBeInTheDocument();
    await click('Reload');
    await waitFor(() => expect(screen.getByLabelText(/Store name/)).toHaveValue('Indira Nagar'));
    await type(/Store name/, 'x');
    await click('Save changes');
    await waitFor(() => expect(router.push).toHaveBeenCalled());
    expect(sent.at(-1)!.body).toMatchObject({ version: 4, name: 'Indira Nagarx' });
    confirm.mockRestore();
  });

  it('404 shows Store not found without Retry; 5xx offers Retry', async () => {
    fakeBackend({ 'GET /stores/bad': { status: 500 } });
    const { unmount } = renderWithQuery(<StoreEdit id='gone' canListCities={false} />);
    expect(await screen.findByRole('heading', { name: 'Store not found' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    unmount();
    renderWithQuery(<StoreEdit id='bad' canListCities={false} />);
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
