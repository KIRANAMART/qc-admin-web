import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { storeTabs } from '../lib/tabs';
import { allAbilities, closure, store, timings } from '../test-utils';
import type { StoreAbilities, StoreTimings } from '../types';
import { StoreTimingsView } from './store-timings-view';

const toastFn = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: toastFn
}));

const PATH = '/stores/s1/timings';
// Tuesday, 18:40 in India.
const NOW = new Date('2026-12-22T18:40:00+05:30');

/** Opens the store on fewer hours, or with other closures. */
const data = (overrides: Partial<StoreTimings> = {}): StoreTimings => ({
  ...timings(),
  closures: [closure()],
  ...overrides
});

function backend(first: StoreTimings, more: Parameters<typeof fakeBackend>[0] = {}) {
  const state = { timings: first };
  const sent = fakeBackend({
    'GET /stores/s1': { body: { data: store() } },
    [`GET ${PATH}`]: () => ({ body: { data: state.timings } }),
    [`PUT ${PATH}`]: ({ body }) => {
      const { days } = body as { days: NonNullable<StoreTimings['hours']>['days'] };
      state.timings = { ...state.timings, hours: { ...timings().hours!, days, version: 2 } };
      return { body: { data: state.timings } };
    },
    ...more
  });
  const writes = () => sent.filter(({ method }) => method !== 'GET');
  return { state, writes };
}

const renderPage = (abilities: Partial<StoreAbilities> = {}) =>
  renderWithQuery(
    <StoreTimingsView
      id='s1'
      abilities={{ ...allAbilities, ...abilities }}
      tabs={storeTabs(['*'], ['R1', 'R1-lite'])}
    />
  );

const select = (label: string, value: string) =>
  userEvent.selectOptions(screen.getByLabelText(label), value);
const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
const saveButton = () => screen.findByRole('button', { name: 'Save hours' });
// The calendar of a date field is a dialog too, after this one.
const inDialog = () => within(screen.getAllByRole('dialog')[0]!);

async function pickMenu(closureName: string, item: string) {
  await userEvent.click(await screen.findByRole('button', { name: `Actions for ${closureName}` }));
  await userEvent.click(await screen.findByRole('menuitem', { name: item }));
}
async function pickDay(label: string, day: RegExp) {
  await userEvent.click(inDialog().getByLabelText(new RegExp(`^${label}`)));
  await userEvent.click(await screen.findByRole('button', { name: day }));
}

describe('StoreTimingsView (STR-W3.2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows what the hours mean now, seven days and the closures', async () => {
    backend(data());
    renderPage();
    expect(screen.getByRole('status', { name: 'Loading timings' })).toBeInTheDocument();
    expect(await screen.findByText('Taking orders.')).toBeInTheDocument();
    expect(screen.getByText(/Next closure: Republic Day, 26 Jan 2027/)).toBeInTheDocument();
    expect(screen.getAllByRole('switch')).toHaveLength(7);
    expect(screen.getByLabelText('Sunday closes')).toHaveValue('00:00');
    expect(await saveButton()).toBeDisabled();
  });

  it('new store: Monday, copy to all days, save all seven', async () => {
    const { writes } = backend(
      data({
        store: { ...timings().store, status: 'setup' },
        hours: null,
        now: null,
        closures: []
      })
    );
    renderPage();
    expect(await screen.findByText('No hours yet.')).toBeInTheDocument();
    await select('Monday opens', '06:00');
    await select('Monday closes', '22:00');
    await click('Copy Monday to all days');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Friday 24 hours' }));
    await userEvent.click(screen.getByRole('switch', { name: 'Sunday open' }));
    await userEvent.click(await saveButton());
    await waitFor(() => expect(toastFn.success).toHaveBeenCalledWith('Hours saved'));
    const { days, version } = writes()[0]!.body as {
      days: { mode: string; closes_at: string | null }[];
      version: null;
    };
    expect(version).toBeNull();
    expect(days.map(({ mode }) => mode)).toEqual([
      ...Array.from({ length: 4 }, () => 'hours'),
      'all_day',
      'hours',
      'closed'
    ]);
    expect(days[3]!.closes_at).toBe('22:00');
    expect(await saveButton()).toBeDisabled();
  });

  it('wrong days are named, focused, and nothing is sent', async () => {
    const { writes } = backend(data());
    renderPage();
    await saveButton();
    await select('Wednesday opens', '22:00');
    await select('Wednesday closes', '06:00');
    await userEvent.click(await saveButton());
    const row = within(screen.getByRole('group', { name: 'Wednesday' }));
    expect(await row.findByText(/Closing time must be after opening time/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Wednesday opens')).toHaveFocus());
    expect(writes()).toHaveLength(0);
    await select('Wednesday closes', '23:30');
    await waitFor(() => expect(row.queryByText(/Closing time/)).not.toBeInTheDocument());
  });

  it('at least one day must be open', async () => {
    const { writes } = backend(data());
    renderPage();
    await saveButton();
    for (const toggle of screen.getAllByRole('switch')) await userEvent.click(toggle);
    await userEvent.click(await saveButton());
    expect(await screen.findByText('At least one day must be open.')).toBeInTheDocument();
    expect(writes()).toHaveLength(0);
  });

  it('Discard goes back to the saved hours', async () => {
    backend(data());
    renderPage();
    await saveButton();
    await select('Monday closes', '21:00');
    await click('Discard');
    expect(screen.getByLabelText('Monday closes')).toHaveValue('00:00');
    expect(await saveButton()).toBeDisabled();
  });

  it('hours that end the orders of today ask first', async () => {
    const { writes } = backend(data());
    renderPage();
    await saveButton();
    await select('Tuesday closes', '17:00');
    await userEvent.click(await saveButton());
    expect(await screen.findByRole('dialog')).toHaveTextContent(
      /The new Tuesday hours are 06:00 to 17:00.*again at 06:00 tomorrow/
    );
    expect(writes()).toHaveLength(0);
    await click('Save and stop orders');
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]!.body).toMatchObject({ version: 1 });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('changed by someone else: the form stays until Reload', async () => {
    const { state } = backend(data(), {
      [`PUT ${PATH}`]: () => {
        const hours = structuredClone(timings().hours!);
        hours.days[0]!.closes_at = '20:00';
        state.timings = data({ hours: { ...hours, version: 7 } });
        return { status: 409, body: { code: 'TIMINGS_VERSION_CONFLICT', detail: 'x' } };
      }
    });
    renderPage();
    await saveButton();
    await select('Monday closes', '21:00');
    await userEvent.click(await saveButton());
    expect(await screen.findByText(/These hours were updated by someone else/)).toBeVisible();
    expect(screen.getByLabelText('Monday closes')).toHaveValue('21:00');
    await click('Reload');
    await waitFor(() => expect(screen.getByLabelText('Monday closes')).toHaveValue('20:00'));
  });

  it('adds a closure of one day', async () => {
    const { writes } = backend(data(), {
      'POST /stores/s1/closures': { status: 201, body: { data: closure({ id: 'c2' }) } }
    });
    renderPage();
    await saveButton();
    await click('Add closure');
    await userEvent.type(await screen.findByLabelText(/^Name/), 'Christmas');
    expect(screen.getByText('Customers see: Closed for Christmas')).toBeInTheDocument();
    await pickDay('First day', /December 25/);
    await userEvent.click(inDialog().getByRole('button', { name: 'Add closure' }));
    await waitFor(() => expect(toastFn.success).toHaveBeenCalledWith('Christmas added'));
    expect(writes()[0]!.body).toEqual({
      name: 'Christmas',
      starts_on: '2026-12-25',
      ends_on: '2026-12-25'
    });
  });

  it('a closure needs a name and days, and may not overlap another one', async () => {
    const { writes } = backend(
      data({ closures: [closure({ starts_on: '2026-12-25', ends_on: '2026-12-26' })] })
    );
    renderPage();
    await saveButton();
    await click('Add closure');
    await userEvent.click(inDialog().getByRole('button', { name: 'Add closure' }));
    expect(await screen.findByText('Enter 2 to 40 letters')).toBeInTheDocument();
    expect(screen.getByText('Pick the first day')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^Name/), 'Repair work');
    await pickDay('First day', /December 25/);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'These days overlap Republic Day, 25 to 26 Dec 2026.'
    );
    await userEvent.click(inDialog().getByRole('button', { name: 'Add closure' }));
    expect(writes()).toHaveLength(0);
  });

  it('a closure that starts today asks once more', async () => {
    const { writes } = backend(data(), {
      'POST /stores/s1/closures': { status: 201, body: { data: closure() } }
    });
    renderPage();
    await saveButton();
    await click('Add closure');
    await userEvent.type(await screen.findByLabelText(/^Name/), 'Flood');
    await pickDay('First day', /December 22/);
    await userEvent.click(inDialog().getByRole('button', { name: 'Add closure' }));
    expect(await screen.findByText('Close today?')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent(/again at 06:00 tomorrow/);
    await click('Back');
    // Everything typed is still there.
    expect(await screen.findByLabelText(/^Name/)).toHaveValue('Flood');
    await userEvent.click(inDialog().getByRole('button', { name: 'Add closure' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Close today' }));
    await waitFor(() => expect(writes()).toHaveLength(1));
  });

  it('edits with the version, and shows what the backend refuses', async () => {
    const { writes } = backend(data(), {
      'PATCH /stores/s1/closures/c1': {
        status: 409,
        body: { code: 'CLOSURE_VERSION_CONFLICT', detail: 'Updated by someone else.' }
      }
    });
    renderPage();
    await pickMenu('Republic Day', 'Edit');
    const name = await screen.findByLabelText(/^Name/);
    expect(name).toHaveValue('Republic Day');
    await userEvent.type(name, ' 2027');
    await click('Save closure');
    expect(await screen.findByText(/Updated by someone else\./)).toBeInTheDocument();
    expect(writes()[0]!.body).toEqual({
      name: 'Republic Day 2027',
      starts_on: '2027-01-26',
      ends_on: '2027-01-26',
      version: 1
    });
  });

  it('removes a closure after a question', async () => {
    const { state, writes } = backend(data(), {
      'DELETE /stores/s1/closures/c1': () => {
        state.timings = data({ closures: [] });
        return {};
      }
    });
    renderPage();
    await pickMenu('Republic Day', 'Remove');
    expect(await screen.findByRole('dialog')).toHaveTextContent(
      'The store will take orders on 26 Jan 2027 in its normal hours, 06:00 to 00:00.'
    );
    await click('Remove closure');
    expect(await screen.findByText(/No closures planned/)).toBeInTheDocument();
    expect(writes()).toHaveLength(1);
    expect(toastFn.success).toHaveBeenCalledWith('Republic Day removed');
  });

  it('view only: plain text, no buttons', async () => {
    backend(data());
    renderPage({ canEditTimings: false });
    expect(await screen.findAllByText('06:00 to 00:00')).toHaveLength(7);
    expect(screen.getByText('Republic Day')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('5xx offers Retry, 404 shows Store not found', async () => {
    fakeBackend({ [`GET ${PATH}`]: { status: 500 } });
    const { unmount } = renderPage();
    expect(await screen.findByText(/Couldn't load the timings\. Request id/)).toBeInTheDocument();
    unmount();
    fakeBackend({});
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Store not found' })).toBeInTheDocument();
  });
});
