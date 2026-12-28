import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { paged } from '@/features/catalog-masters/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { sampleStores } from '../../test-utils';
import type { Coupon, CouponAbilities } from '../../types';
import { coupon, delhi40, mayAllCoupons, newYear100, NOW } from '../test-utils';
import { CouponCreate } from './coupon-create';
import { CouponEdit } from './coupon-edit';

const push = vi.fn();
const router = { push };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const COUPONS = '/pricing/coupons';
type Options = { abilities?: Partial<CouponAbilities>; routes?: Parameters<typeof fakeBackend>[0] };

function add({
  abilities = {},
  routes = {},
  copyOf = null
}: Options & { copyOf?: string | null } = {}) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    [`GET ${COUPONS}/c-save50`]: { body: { data: coupon() } },
    [`POST ${COUPONS}`]: ({ body }) => ({
      status: 201,
      body: {
        data: { ...newYear100, ...(body as object), status: 'starts_later', places: [] }
      }
    }),
    ...routes
  });
  renderWithQuery(
    <>
      <CouponCreate copyOf={copyOf} abilities={{ ...mayAllCoupons, ...abilities }} />
      <Toaster />
    </>
  );
  return sent;
}

function edit(saved: Coupon, { abilities = {}, routes = {} }: Options = {}) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    [`GET ${COUPONS}/${saved.id}`]: { body: { data: saved } },
    [`PATCH ${COUPONS}/${saved.id}`]: { body: { data: saved } },
    ...routes
  });
  renderWithQuery(
    <>
      <CouponEdit id={saved.id} abilities={{ ...mayAllCoupons, ...abilities }} />
      <Toaster />
    </>
  );
  return sent;
}

const box = (name: RegExp) => screen.findByRole('textbox', { name });
const fill = async (name: RegExp, text: string) => {
  const input = await box(name);
  await userEvent.clear(input);
  if (text) await userEvent.type(input, text);
};
const date = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = (name = 'Add coupon') => userEvent.click(screen.getByRole('button', { name }));
const writes = (sent: ReturnType<typeof fakeBackend>) =>
  sent.filter(({ method }) => method !== 'GET');

async function fillWeekend() {
  await fill(/^Code/, 'weekend60');
  await fill(/^Amount off/, '60');
  await fill(/^From an item total/, '349');
  date(/^Starts( \*)?$/, '2027-01-02');
  date(/^Ends( \*)?$/, '2027-01-31');
  await fill(/^Orders in total/, '1000');
}

beforeAll(() => {
  // The search picker measures its list; jsdom can't.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});
beforeEach(() => {
  push.mockClear();
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => vi.useRealTimers());

describe('add a coupon (PRC-W3.2)', () => {
  it('shows what customers see and what it costs, then adds it', async () => {
    const sent = add();
    expect(await screen.findByText('Shows up when the discount is filled in.')).toBeVisible();
    await fillWeekend();
    expect(screen.getByText('₹60 off')).toBeVisible();
    expect(
      screen.getByText('On orders from ₹349. Until 31 January. Once for each customer.')
    ).toBeVisible();
    expect(screen.getByText('₹340.00')).toBeVisible();
    expect(screen.getByText('At most ₹60,000')).toBeVisible();
    expect(screen.getByText('Ready.')).toBeVisible();
    await save();
    expect(await screen.findByText('WEEKEND60 is added and starts on 2 January')).toBeVisible();
    expect(push).toHaveBeenCalledWith('/dashboard/pricing/coupons?status=starts_later');
    expect(writes(sent)[0]!.body).toMatchObject({
      code: 'WEEKEND60',
      amount_paise: 6_000,
      min_order_paise: 34_900,
      total_limit: 1_000,
      per_customer_limit: 1,
      scope_type: 'all',
      is_listed: true
    });
  });

  it('names every wrong field and sends nothing', async () => {
    const sent = add();
    await fill(/^Code/, 'NY');
    await save();
    expect(
      await screen.findByText('Use 4 to 15 letters and numbers, no spaces or signs')
    ).toBeVisible();
    expect(screen.getByText('Enter whole rupees, 1 to 5,000')).toBeVisible();
    expect(screen.getByText('Pick a start date')).toBeVisible();
    expect(screen.getByText('Some fields need a correction.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Add coupon' })).toBeDisabled();
    await waitFor(() => expect(screen.getByRole('textbox', { name: /^Code/ })).toHaveFocus());
    expect(writes(sent)).toEqual([]);
  });

  it('asks before a coupon goes live at once', async () => {
    const sent = add({
      routes: {
        [`POST ${COUPONS}`]: { status: 201, body: { data: coupon({ code: 'WEEKEND60' }) } }
      }
    });
    await box(/^Code/);
    await fillWeekend();
    date(/^Starts( \*)?$/, '2026-12-28');
    await save();
    const question = await screen.findByRole('dialog', { name: 'Add WEEKEND60 and go live now?' });
    expect(question).toHaveTextContent('Customers in all cities see it at once.');
    expect(question).toHaveTextContent('Costs us at most ₹60,000');
    expect(writes(sent)).toEqual([]);
    await userEvent.click(within(question).getByRole('button', { name: 'Add and go live' }));
    expect(await screen.findByText('WEEKEND60 is added and live now')).toBeVisible();
    expect(push).toHaveBeenCalledWith('/dashboard/pricing/coupons');
  });

  it('puts the answer of the backend next to the code', async () => {
    add({
      routes: {
        [`POST ${COUPONS}`]: {
          status: 400,
          body: {
            code: 'VALIDATION_FAILED',
            errors: [
              {
                field: 'code',
                message: 'This code belongs to a coupon that ended on 12 Nov 2026.'
              }
            ]
          }
        }
      }
    });
    await box(/^Code/);
    await fillWeekend();
    await save();
    expect(
      await screen.findByText('This code belongs to a coupon that ended on 12 Nov 2026.')
    ).toBeVisible();
    await fill(/^Code/, 'WEEKEND61');
    expect(screen.getByRole('button', { name: 'Add coupon' })).toBeEnabled();
  });

  it('keeps what was typed when the server is down', async () => {
    add({ routes: { [`POST ${COUPONS}`]: { status: 503, body: { request_id: '7fc4-0e9d' } } } });
    await box(/^Code/);
    await fillWeekend();
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The coupon was not saved. Try again. Request id 7fc4-0e9d.'
    );
    expect(await box(/^Code/)).toHaveValue('weekend60');
  });

  it('warns about a very high discount and about no upper limit', async () => {
    add();
    await fill(/^Amount off/, '60');
    await fill(/^From an item total/, '99');
    expect(screen.getByText('A ₹99 order gets ₹60 off, that is 61%.')).toBeVisible();
    expect(screen.getByText('No upper limit.')).toBeVisible();
  });

  it('sends a percentage for chosen stores, by code only', async () => {
    const sent = add();
    await box(/^Code/);
    await userEvent.click(screen.getByRole('radio', { name: 'Percentage' }));
    await fill(/^Code/, 'FRUIT15');
    await fill(/^Percent off/, '15');
    await fill(/^At most/, '75');
    await fill(/^From an item total/, '199');
    date(/^Starts( \*)?$/, '2027-01-02');
    date(/^Ends( \*)?$/, '2027-01-31');
    expect(screen.getByText(/From ₹500 the discount stays ₹75/)).toBeVisible();
    await userEvent.click(screen.getByRole('radio', { name: 'Chosen stores' }));
    await save();
    expect(await screen.findByText('Pick at least one store')).toBeVisible();
    await userEvent.click(screen.getByRole('combobox', { name: /Add a store/ }));
    await userEvent.click(await screen.findByRole('option', { name: /Whitefield/ }));
    expect(screen.getByRole('button', { name: 'Remove Whitefield, BLR-02' })).toBeVisible();
    await userEvent.click(screen.getByRole('switch'));
    expect(screen.getByText('Not in the list.')).toBeVisible();
    await save();
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toMatchObject({
      type: 'percent',
      percent: 15,
      max_discount_paise: 7_500,
      scope_type: 'store',
      place_ids: ['s2'],
      is_listed: false
    });
  });

  it('gives a city head only the own city', async () => {
    const sent = add({
      abilities: { allCities: false },
      routes: { 'GET /stores': { body: paged(sampleStores.slice(0, 2)) } }
    });
    expect(await screen.findByRole('radio', { name: 'Only Bengaluru' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: 'All cities' })).toBeNull();
    await fillWeekend();
    await save();
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toMatchObject({ scope_type: 'city', place_ids: ['blr'] });
  });

  it('starts a copy with the values of another, without code and dates', async () => {
    add({ copyOf: 'c-save50' });
    expect(await screen.findByRole('heading', { name: 'Copy of SAVE50' })).toBeVisible();
    expect(await box(/^Amount off/)).toHaveValue('50');
    expect(await box(/^Code/)).toHaveValue('');
    expect(await box(/^Code/)).toBeEnabled();
    expect(screen.getByText('Give the copy its own code and dates.')).toBeVisible();
  });

  it('asks before it is left with unsaved values', async () => {
    add();
    await fill(/^Code/, 'WEEKEND60');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    const question = within(await screen.findByRole('dialog', { name: 'Leave without saving?' }));
    expect(question.getByText('The coupon is not added.')).toBeVisible();
    expect(push).not.toHaveBeenCalled();
    await userEvent.click(question.getByRole('button', { name: 'Leave' }));
    expect(push).toHaveBeenCalledWith('/dashboard/pricing/coupons');
  });
});

describe('edit a coupon (PRC-W3.2)', () => {
  it('locks the offer after the first use and saves the rest with its version', async () => {
    const sent = edit(coupon());
    expect(await screen.findByText('1,284 orders used this coupon.')).toBeVisible();
    for (const name of [/^Code/, /^Amount off/, /^From an item total/]) {
      expect(await box(name)).toBeDisabled();
    }
    expect(screen.getByLabelText(/^Starts( \*)?$/)).toBeDisabled();
    expect(screen.getByLabelText(/^Ends( \*)?$/)).toBeEnabled();
    expect(screen.getByRole('link', { name: 'make a copy' })).toBeVisible();
    expect(screen.getByText(/₹64,200 given so far, in 1,284 orders/)).toBeVisible();
    expect(screen.getByText('No changes yet.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();

    await fill(/^Orders in total/, '8000');
    expect(screen.getByText('You changed 1 field.')).toBeVisible();
    await fill(/^Note(?! for)/, 'Going well');
    await save('Save changes');
    expect(await screen.findByText('SAVE50 is saved')).toBeVisible();
    expect(writes(sent)[0]!.body).toMatchObject({
      code: 'SAVE50',
      total_limit: 8_000,
      version: 4,
      change_note: 'Going well'
    });
  });

  it('refuses a limit below the uses', async () => {
    const sent = edit(coupon());
    await fill(/^Orders in total/, '1000');
    await save('Save changes');
    expect(await screen.findByText('Already used 1,284 times. Enter 1,284 or more')).toBeVisible();
    expect(writes(sent)).toEqual([]);
  });

  it('says when a used up coupon goes live again', async () => {
    edit(delhi40);
    expect(await screen.findByText('This coupon is used up.')).toBeVisible();
    await fill(/^Orders in total/, '800');
    expect(screen.getByText('DELHI40 goes live again when you save.')).toBeVisible();
  });

  it('stops when someone else saved first, and loads the new values', async () => {
    let saved = coupon();
    edit(saved, {
      routes: {
        [`GET ${COUPONS}/c-save50`]: () => ({ body: { data: saved } }),
        [`PATCH ${COUPONS}/c-save50`]: {
          status: 409,
          body: { code: 'COUPON_VERSION_CONFLICT', detail: '-', changed_by: 'Ravi Kumar' }
        }
      }
    });
    await fill(/^Orders in total/, '8000');
    await save('Save changes');
    expect(await screen.findByRole('alert')).toHaveTextContent('Ravi Kumar updated this coupon');
    expect(screen.getByText('Load the new values first.')).toBeVisible();
    saved = coupon({ total_limit: 6_000, version: 5 });
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    await waitFor(async () => expect(await box(/^Orders in total/)).toHaveValue('6000'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('is read only for a coupon of all cities when you look after one', async () => {
    edit(coupon({ can_change: false }), {
      abilities: { allCities: false },
      routes: { 'GET /stores': { body: paged(sampleStores.slice(0, 2)) } }
    });
    expect(await screen.findByRole('heading', { name: 'SAVE50' })).toBeVisible();
    expect(await box(/^Orders in total/)).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'All cities' })).toBeChecked();
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
  });

  it('says the same for a deleted coupon and for one of another city', async () => {
    edit(coupon(), { routes: { [`GET ${COUPONS}/c-save50`]: { status: 404, body: {} } } });
    expect(await screen.findByText('Coupon not found')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to coupons' })).toBeVisible();
  });
});
