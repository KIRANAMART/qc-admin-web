import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { storeTabs } from '../lib/tabs';
import { allAbilities, closedStore, setupStore, store, timings } from '../test-utils';
import type { Store, StoreAbilities } from '../types';
import { StoreDetail } from './store-detail';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
const toastFn = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: toastFn
}));

const problem = (status: number, code: string, detail: string) => ({
  status,
  body: { status, code, detail }
});
const area = {
  store: {},
  area: { radius_km: 3.2, area_km2: 32.1, store_moved: false },
  neighbours: []
};

/** The store as the backend has it now; tests change it through `state.store`. */
function backend(first: Store, more: Parameters<typeof fakeBackend>[0] = {}) {
  const state = { store: first };
  const sent = fakeBackend({
    'GET /stores/s1': () => ({ body: { data: state.store } }),
    'GET /stores/s1/timings': { body: { data: timings() } },
    'GET /stores/s1/service-area': { body: { data: area } },
    ...more
  });
  return { state, sent };
}

const renderPage = (abilities: Partial<StoreAbilities> = {}, permissions = ['*'], id = 's1') =>
  renderWithQuery(
    <StoreDetail
      id={id}
      abilities={{ ...allAbilities, ...abilities }}
      tabs={storeTabs(permissions, ['R1', 'R1-lite'])}
    />
  );
const theSwitch = () => screen.findByRole('switch', { name: 'Taking orders' });
const dialogButton = (name: string) =>
  within(screen.getByRole('dialog')).getByRole('button', { name });

async function pickReason(name: string) {
  await userEvent.click(await screen.findByRole('combobox', { name: /Reason/ }));
  await userEvent.click(await screen.findByRole('option', { name }));
}

describe('StoreDetail (STR-W2.3)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('open: switch, details, setup steps and history', async () => {
    backend(store());
    renderPage();
    expect(screen.getByRole('status', { name: 'Loading store' })).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(await theSwitch()).toBeChecked();
    expect(screen.getByRole('heading', { name: 'Indiranagar' })).toBeInTheDocument();
    expect(await screen.findByText(/^Open now, until 00:00/)).toBeInTheDocument();
    expect(screen.getByText('22, 100 Feet Road, Indiranagar, Bengaluru 560038')).toBeVisible();
    expect(screen.getByText('+91 98000 00001')).toBeInTheDocument();
    expect(await screen.findByText('3.2 km around the store')).toBeInTheDocument();
    expect(await screen.findByText('Every day 06:00 to 00:00')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Timings' })).toHaveAttribute(
      'href',
      '/dashboard/stores/s1/timings'
    );
    expect(screen.getByRole('link', { name: 'See all' })).toHaveAttribute(
      'href',
      '/dashboard/access/audit?range=30d&record=s1'
    );
    expect(screen.getByRole('link', { name: /Open in Google Maps/ })).toBeInTheDocument();
  });

  it('closing asks for a reason and shows who closed it', async () => {
    const { state, sent } = backend(store(), {
      'POST /stores/s1/close': () => {
        state.store = closedStore();
        return { body: { data: state.store } };
      }
    });
    renderPage();
    await userEvent.click(await theSwitch());
    expect(await screen.findByRole('dialog')).toHaveTextContent('Close Indiranagar?');
    expect(dialogButton('Close store')).toBeDisabled();
    await pickReason('Power or equipment failure');
    await userEvent.type(screen.getByLabelText(/Note/), 'Transformer down');
    await userEvent.click(dialogButton('Close store'));
    expect(await screen.findByText(/^Closed since 20 Dec 2026/)).toBeInTheDocument();
    expect(sent.find((r) => r.method === 'POST')!.body).toEqual({
      reason: 'power_or_equipment',
      note: 'Transformer down'
    });
    expect(await theSwitch()).not.toBeChecked();
    expect(screen.getByText('Not taking orders')).toBeInTheDocument();
    expect(toastFn.success).toHaveBeenCalledWith('Indiranagar is closed');
  });

  it('Other needs a note: nothing is sent and the dialog stays', async () => {
    const { sent } = backend(store());
    renderPage();
    await userEvent.click(await theSwitch());
    await pickReason('Other');
    await userEvent.click(dialogButton('Close store'));
    expect(
      await screen.findByText('Write a short note when the reason is Other')
    ).toBeInTheDocument();
    expect(sent.some((r) => r.method === 'POST')).toBe(false);
  });

  it('a failed close keeps the dialog, the request id and the switch', async () => {
    backend(store(), { 'POST /stores/s1/close': problem(500, 'SERVER_ERROR', 'Boom') });
    renderPage();
    await userEvent.click(await theSwitch());
    await pickReason('Bad weather');
    await userEvent.click(dialogButton('Close store'));
    expect(await screen.findByText(/Couldn't close the store\. Request id req_test/)).toBeVisible();
    await userEvent.click(dialogButton('Cancel'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await theSwitch()).toBeChecked();
  });

  it('someone else closed it first: says who and shows the new state', async () => {
    const { state } = backend(store(), {
      'POST /stores/s1/close': () => {
        state.store = closedStore();
        return problem(409, 'STORE_ALREADY_CLOSED', 'Ravi Kumar already closed this store.');
      }
    });
    renderPage();
    await userEvent.click(await theSwitch());
    await pickReason('Bad weather');
    await userEvent.click(dialogButton('Close store'));
    await waitFor(() =>
      expect(toastFn.error).toHaveBeenCalledWith('Ravi Kumar already closed this store.')
    );
    expect(await screen.findByText(/^Closed since/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('opening asks once, without a reason', async () => {
    const { state, sent } = backend(closedStore(), {
      'POST /stores/s1/open': () => {
        state.store = store();
        return { body: { data: state.store } };
      }
    });
    renderPage();
    await userEvent.click(await theSwitch());
    expect(await screen.findByRole('dialog')).toHaveTextContent('Open Indiranagar?');
    await userEvent.click(dialogButton('Open store'));
    await waitFor(() => expect(toastFn.success).toHaveBeenCalledWith('Indiranagar is open'));
    expect(sent.some((r) => r.path === '/stores/s1/open')).toBe(true);
    await waitFor(async () => expect(await theSwitch()).toBeChecked());
  });

  it('setup removed meanwhile: the dialog says what to add first', async () => {
    backend(closedStore(), {
      'POST /stores/s1/open': problem(409, 'STORE_NOT_READY', 'Add timings first.')
    });
    renderPage();
    await userEvent.click(await theSwitch());
    await screen.findByRole('dialog');
    await userEvent.click(dialogButton('Open store'));
    expect(await screen.findByText(/Add timings first\./)).toBeInTheDocument();
  });

  it('setup: the switch is locked and the missing steps can be added', async () => {
    const { sent } = backend(setupStore());
    renderPage();
    expect(await theSwitch()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Add a service area and timings, then switch it on.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Add service area' })).toHaveAttribute(
      'href',
      '/dashboard/stores/s1/area'
    );
    expect(screen.getByText(/No changes yet/)).toBeInTheDocument();
    // Nothing is saved yet, so there is nothing to ask for.
    expect(sent.map((r) => r.path)).toEqual(['/stores/s1']);
  });

  it('view only: no switch, no Edit, no hidden tabs, masked phone', async () => {
    const { sent } = backend(store({ contact_phone: '+91 98••• ••001', contact_masked: true }));
    renderPage(
      {
        canEdit: false,
        canSwitch: false,
        canViewHistory: false,
        canViewArea: false,
        canViewTimings: false
      },
      ['stores.list', 'stores.list.view']
    );
    expect(await screen.findByText('+91 98••• ••001')).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'See all' })).not.toBeInTheDocument();
    const tabs = screen.getByRole('navigation', { name: 'Store pages' });
    expect(within(tabs).getAllByRole('link')).toHaveLength(1);
    expect(sent.map((r) => r.path)).toEqual(['/stores/s1']);
  });

  it('404 shows Store not found without Retry; 5xx offers Retry', async () => {
    fakeBackend({ 'GET /stores/bad': { status: 500 } });
    const { unmount } = renderPage({}, ['*'], 'gone');
    expect(await screen.findByRole('heading', { name: 'Store not found' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    unmount();
    renderPage({}, ['*'], 'bad');
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to dark stores' })).toBeInTheDocument();
  });
});
