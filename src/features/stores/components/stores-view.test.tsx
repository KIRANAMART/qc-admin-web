import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cityPage } from '@/features/cities/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  allAbilities,
  bengaluru,
  closedChange,
  closedStore,
  pune,
  store,
  storePage,
  storeRow
} from '../test-utils';
import type { StoreAbilities } from '../types';
import { StoresView } from './stores-view';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const cities = { 'GET /stores/cities': { body: cityPage([bengaluru, pune]) } };
const inSetup = storeRow({
  id: 's2',
  name: 'Baner',
  code: 'PNQ-01',
  city: { id: 'pnq', name: 'Pune' },
  status: 'setup',
  setup: { service_area: true, timings: false }
});
const closed = storeRow({ id: 's3', name: 'HSR', status: 'closed', closed: closedChange });

const renderView = (abilities: Partial<StoreAbilities> = {}, searchParams = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <StoresView abilities={{ ...allAbilities, ...abilities }} />
    </NuqsTestingAdapter>
  );
const openMenu = (name: string) =>
  userEvent.click(screen.getByRole('button', { name: `Actions for ${name}` }));

describe('StoresView (STR-W2.1)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows loading rows, then stores with their hints and the footer', async () => {
    fakeBackend({
      ...cities,
      'GET /stores': { body: storePage([storeRow(), inSetup, closed]) }
    });
    renderView();
    expect(screen.getAllByTestId('store-skeleton').length).toBeGreaterThan(0);
    const table = await screen.findByRole('table', { name: 'Dark stores' });
    expect(await within(table).findByRole('link', { name: 'Indiranagar' })).toHaveAttribute(
      'href',
      '/dashboard/stores/s1'
    );
    expect(within(table).getByText('Needs timings')).toBeInTheDocument();
    expect(within(table).getByText(/Power or equipment failure/)).toBeInTheDocument();
    expect(screen.getByText('3 stores: 1 open, 1 closed, 1 in setup')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+ Add store' })).toBeInTheDocument();
  });

  it('?city= from the Cities page filters, and Clear filters resets everything', async () => {
    const sent = fakeBackend({
      ...cities,
      'GET /stores': (req) => ({ body: storePage(req.search.get('type') ? [] : [storeRow()]) })
    });
    renderView({}, '?city=blr&q=white');
    await screen.findAllByText('Indiranagar');
    const lists = () => sent.filter((r) => r.path === '/stores');
    expect(lists()[0]!.search.get('city_id')).toBe('blr');
    await waitFor(() => expect(screen.getByLabelText('City')).toHaveValue('blr'));
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'franchise');
    expect(await screen.findByText('No stores match')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filter (2)' })).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!);
    await screen.findAllByText('Indiranagar');
    expect([...lists().at(-1)!.search.keys()]).not.toEqual(
      expect.arrayContaining(['city_id', 'type', 'search'])
    );
  });

  it('before the first store: no search, one button to add', async () => {
    fakeBackend({ ...cities, 'GET /stores': { body: storePage([]) } });
    renderView();
    expect(await screen.findByText('No dark stores yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add your first store' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Search stores')).not.toBeInTheDocument();
  });

  it('shows the error with its request id and retries', async () => {
    let fail = true;
    fakeBackend({
      ...cities,
      'GET /stores': () => (fail ? { status: 500 } : { body: storePage([storeRow()]) })
    });
    renderView();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load stores. Request id req_test."
    );
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect((await screen.findAllByText('Indiranagar')).length).toBeGreaterThan(0);
  });

  it('a city head with one city has no City filter', async () => {
    const sent = fakeBackend({
      'GET /stores/cities': { body: cityPage([bengaluru]) },
      'GET /stores': { body: storePage([storeRow()]) }
    });
    renderView({ allCities: false });
    await screen.findAllByText('Indiranagar');
    await waitFor(() => expect(sent.some((r) => r.path === '/stores/cities')).toBe(true));
    expect(screen.queryByLabelText('City')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Type')).toBeInTheDocument();
  });

  it('view only: no add button and only View in the menu', async () => {
    fakeBackend({ 'GET /stores': { body: storePage([storeRow()]) } });
    renderView({
      canCreate: false,
      canEdit: false,
      canSwitch: false,
      canViewHistory: false,
      canListCities: false
    });
    await screen.findAllByText('Indiranagar');
    expect(screen.queryByRole('link', { name: '+ Add store' })).not.toBeInTheDocument();
    await openMenu('Indiranagar');
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual([
      'View'
    ]);
  });

  it('row menu closes a store and warns when it is the last open one', async () => {
    let current = storeRow();
    const sent = fakeBackend({
      ...cities,
      'GET /stores': () => ({ body: storePage([current]) }),
      'GET /stores/s1': { body: { data: store({ last_open_in_live_city: true }) } },
      'POST /stores/s1/close': () => {
        current = { ...closed, id: 's1', name: 'Indiranagar' };
        return { body: { data: closedStore() } };
      }
    });
    renderView();
    await screen.findAllByText('Indiranagar');
    await openMenu('Indiranagar');
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Close store' }));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText(/last open store in Bengaluru/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('combobox', { name: /Reason/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'Bad weather' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close store' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.find((r) => r.method === 'POST')!.body).toEqual({
      reason: 'bad_weather',
      note: null
    });
    expect(await screen.findByText('1 store')).toBeInTheDocument();
    expect((await screen.findAllByText(/Power or equipment failure/)).length).toBeGreaterThan(0);
  });

  it('a store without its setup can not be opened from the menu', async () => {
    fakeBackend({ ...cities, 'GET /stores': { body: storePage([inSetup]) } });
    renderView();
    await screen.findAllByText('Baner');
    await openMenu('Baner');
    expect(await screen.findByRole('menuitem', { name: 'Open store' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });
});
