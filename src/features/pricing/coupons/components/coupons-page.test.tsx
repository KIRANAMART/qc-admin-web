import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { paged } from '@/features/catalog-masters/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { changes } from '../../settings/test-utils';
import { sampleStores } from '../../test-utils';
import type { Coupon, CouponAbilities } from '../../types';
import {
  coupon,
  couponPage,
  mayAllCoupons,
  newYear100,
  NOW,
  rain20,
  sampleChanges,
  sampleCoupons
} from '../test-utils';
import { CouponsPage } from './coupons-page';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const COUPONS = '/pricing/coupons';

function open(
  search = '',
  {
    abilities = {},
    routes = {},
    all = sampleCoupons()
  }: {
    abilities?: Partial<CouponAbilities>;
    routes?: Parameters<typeof fakeBackend>[0];
    all?: Coupon[];
  } = {}
) {
  const sent = fakeBackend({
    [`GET ${COUPONS}`]: ({ search: query }) => ({
      body: couponPage(
        all.filter(({ code }) => code.toLowerCase().includes(query.get('search') ?? '')),
        query.get('status') ?? 'live'
      )
    }),
    [`GET ${COUPONS}/c-save50`]: { body: { data: coupon() } },
    [`GET ${COUPONS}/c-save50/history`]: { body: changes(sampleChanges()) },
    'GET /stores': { body: paged(sampleStores) },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <CouponsPage abilities={{ ...mayAllCoupons, ...abilities }} />
      <Toaster />
    </NuqsTestingAdapter>
  );
  return sent;
}

const table = async () => within(await screen.findByRole('table', { name: 'Coupons' }));
const menu = async (code: string) =>
  userEvent.click(await (await table()).findByRole('button', { name: `Actions for ${code}` }));
const items = async () =>
  (await screen.findAllByRole('menuitem')).map(({ textContent }) => textContent);
const item = async (name: RegExp | string) =>
  userEvent.click(await screen.findByRole('menuitem', { name }));
const writes = (sent: ReturnType<typeof fakeBackend>) =>
  sent.filter(({ method }) => method !== 'GET');

beforeEach(() => {
  push.mockClear();
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => vi.useRealTimers());

describe('CouponsPage (PRC-W3.1)', () => {
  it('shows the live coupons with what they give, where, and how often they were used', async () => {
    open();
    const rows = await table();
    expect(await rows.findByRole('link', { name: 'SAVE50' })).toHaveAttribute(
      'href',
      '/dashboard/pricing/coupons/c-save50/edit'
    );
    const row = within(rows.getByRole('row', { name: /FRESH20/ }));
    expect(row.getByText('20% off, up to ₹100 from ₹199')).toBeVisible();
    expect(row.getByText('20 Dec to 5 Jan')).toBeVisible();
    expect(row.getByText('Bengaluru')).toBeVisible();
    expect(row.getByText('412 of 1,000')).toBeVisible();
    expect(rows.getByText('By code only')).toBeVisible();
    expect(rows.queryByText('NEWYEAR100')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Finished 3' })).toBeVisible();
    expect(screen.getByText('3 coupons')).toBeVisible();
    expect(screen.getByRole('link', { name: '+ Add coupon' })).toHaveAttribute(
      'href',
      '/dashboard/pricing/coupons/new'
    );
  });

  it('changes tab, place and search in the address', async () => {
    const sent = open();
    await userEvent.click(await screen.findByRole('tab', { name: /Finished/ }));
    expect(await (await table()).findByText('Used up')).toBeVisible();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Where' }), 'store:s1');
    await waitFor(() => expect(sent.at(-1)!.search.get('store_id')).toBe('s1'));
    await userEvent.type(screen.getByRole('searchbox'), 'summer');
    expect(await screen.findByText('No coupons match')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(await (await table()).findByText('RAIN20')).toBeVisible();
  });

  it('offers what fits the coupon: delete only while nobody used it', async () => {
    open('?status=all');
    await menu('SAVE50');
    expect(await items()).toEqual([
      'Edit',
      'Make a copy',
      'See uses',
      'Change history',
      'Switch off'
    ]);
    await userEvent.keyboard('{Escape}');
    await menu('NEWYEAR100');
    expect(await items()).toEqual([
      'Edit',
      'Make a copy',
      'Change history',
      'Switch off',
      'Delete'
    ]);
    await item('Make a copy');
    expect(push).toHaveBeenCalledWith('/dashboard/pricing/coupons/new?copy=c-newyear100');
  });

  it('switches off with a note, and Undo switches on again', async () => {
    const sent = open('', {
      routes: {
        [`POST ${COUPONS}/c-save50/switch-off`]: { body: { data: coupon() } },
        [`POST ${COUPONS}/c-save50/switch-on`]: { body: { data: coupon() } }
      }
    });
    await menu('SAVE50');
    await item('Switch off');
    const question = within(await screen.findByRole('dialog', { name: 'Switch off SAVE50?' }));
    expect(question.getByText('1,284 orders that used it keep their discount')).toBeVisible();
    expect(question.getByText('You can switch it on again until 15 January')).toBeVisible();
    await userEvent.type(question.getByRole('textbox', { name: 'Note' }), 'Too expensive');
    await userEvent.click(question.getByRole('button', { name: 'Switch off' }));
    expect(await screen.findByText('SAVE50 is switched off')).toBeVisible();
    expect(writes(sent)[0]).toMatchObject({ body: { note: 'Too expensive' } });
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('SAVE50 is on again')).toBeVisible();
    expect(writes(sent)[1]!.path).toBe(`${COUPONS}/c-save50/switch-on`);
  });

  it('says that nothing changed when switching off fails', async () => {
    open('', {
      routes: {
        [`POST ${COUPONS}/c-save50/switch-off`]: { status: 500, body: { request_id: '88d1-3f1c' } }
      }
    });
    await menu('SAVE50');
    await item('Switch off');
    await userEvent.click(await screen.findByRole('button', { name: 'Switch off' }));
    const banner = await screen.findByRole('alert');
    expect(banner).toHaveTextContent(
      'SAVE50 is still live. Switching off did not work. Try again. Request id 88d1-3f1c.'
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('switches on while uses are left, else the menu says why not', async () => {
    const sent = open('?status=finished', {
      all: [rain20, { ...rain20, id: 'c-full', code: 'FULL20', used_count: 500 }],
      routes: { [`POST ${COUPONS}/c-rain20/switch-on`]: { body: { data: rain20 } } }
    });
    await menu('FULL20');
    expect(await screen.findByRole('menuitem', { name: /Every use is taken/ })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    await userEvent.keyboard('{Escape}');
    await menu('RAIN20');
    await item('Switch on');
    const question = await screen.findByRole('dialog', { name: 'Switch on RAIN20?' });
    expect(question).toHaveTextContent(
      'Customers in Bengaluru and Delhi can use it again at once, until 31 December. 439 of 500 uses are left.'
    );
    await userEvent.click(within(question).getByRole('button', { name: 'Switch on' }));
    expect(await screen.findByText('RAIN20 is switched on')).toBeVisible();
    expect(writes(sent)).toHaveLength(1);
  });

  it('deletes, or says that a customer was faster', async () => {
    open('?status=starts_later', {
      all: [newYear100],
      routes: {
        [`DELETE ${COUPONS}/c-newyear100`]: {
          status: 409,
          body: { code: 'COUPON_HAS_USES', detail: 'A customer has used this coupon.' }
        }
      }
    });
    await menu('NEWYEAR100');
    await item('Delete');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete coupon' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'NEWYEAR100 was not deleted. A customer used it a moment ago. You can switch it off.'
    );
  });

  it('shows the change history with old and new values', async () => {
    open('?history=c-save50');
    const panel = within(await screen.findByRole('dialog', { name: 'Change history' }));
    expect(await panel.findByText('Orders in total 1,000 → 5,000')).toBeVisible();
    expect(panel.getByText('“Going better than planned”')).toBeVisible();
    expect(panel.getByText('Coupon added')).toBeVisible();
    expect(panel.getByText('₹50 off from ₹299, All cities')).toBeVisible();
    expect(await panel.findByText(/Started by itself on 15 Dec 2026, 00:00/)).toBeVisible();
  });

  it('lets a city head change only the coupons of the own city', async () => {
    open('', {
      abilities: { allCities: false },
      all: sampleCoupons().map((one) => ({ ...one, can_change: one.scope_type !== 'all' })),
      routes: { 'GET /stores': { body: paged(sampleStores.slice(0, 2)) } }
    });
    expect(
      await screen.findByText('You can change coupons that are only for Bengaluru.')
    ).toBeVisible();
    const rows = await table();
    expect(await rows.findByRole('button', { name: 'Actions for FRESH20' })).toBeVisible();
    expect(rows.queryByRole('button', { name: 'Actions for SAVE50' })).toBeNull();
  });

  it('has no buttons for someone who may only look', async () => {
    open('', { abilities: { canCreate: false, canEdit: false, canDelete: false } });
    const rows = await table();
    expect(await rows.findByText('SAVE50')).toBeVisible();
    expect(rows.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link', { name: '+ Add coupon' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Usage report' })).toBeVisible();
  });

  it('starts empty, and shows an error with Retry', async () => {
    let broken = true;
    open('', {
      routes: {
        [`GET ${COUPONS}`]: () =>
          broken ? { status: 500, body: { request_id: '88d1-3f0a' } } : { body: couponPage([]) }
      }
    });
    expect(await screen.findByText(/Couldn't load the coupons/)).toHaveTextContent('88d1-3f0a');
    broken = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No coupons yet')).toBeVisible();
  });
});
