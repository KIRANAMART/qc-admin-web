import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { paged } from '@/features/catalog-masters/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { sampleStores } from '../../test-utils';
import type { CouponAbilities } from '../../types';
import {
  coupon,
  couponPage,
  mayAllCoupons,
  newYear100,
  noUsage,
  NOW,
  sampleCoupons,
  sampleUses,
  usageNumbers,
  usageReport,
  usesPage
} from '../test-utils';
import { CouponReportPage } from './coupon-report-page';

const COUPONS = '/pricing/coupons';

function open(
  search = '',
  {
    abilities = {},
    routes = {}
  }: { abilities?: Partial<CouponAbilities>; routes?: Parameters<typeof fakeBackend>[0] } = {}
) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    [`GET ${COUPONS}`]: { body: couponPage(sampleCoupons(), 'all') },
    [`GET ${COUPONS}/report`]: { body: usageReport() },
    [`GET ${COUPONS}/c-save50`]: { body: { data: coupon() } },
    [`GET ${COUPONS}/c-newyear100`]: { body: { data: newYear100 } },
    [`GET ${COUPONS}/c-save50/uses`]: ({ search: query }) => {
      const status = query.get('status');
      const rows = sampleUses().filter((use) => status === null || use.status === status);
      return { body: usesPage(rows, usageNumbers({ orders: 1, given_back: 1 })) };
    },
    [`GET ${COUPONS}/c-newyear100/uses`]: { body: usesPage([], noUsage) },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <CouponReportPage abilities={{ ...mayAllCoupons, ...abilities }} />
    </NuqsTestingAdapter>
  );
  return sent;
}

const last = (sent: ReturnType<typeof fakeBackend>, path: string) =>
  sent.findLast((request) => request.path === path)!.search;

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => vi.useRealTimers());

describe('CouponReportPage (PRC-W3.3)', () => {
  it('shows what all coupons cost in the last 30 days', async () => {
    open();
    const tiles = within(await screen.findByLabelText('Coupon usage'));
    expect(tiles.getByText('₹88,510')).toBeVisible();
    expect(tiles.getByText('13.3% of the item total')).toBeVisible();
    const rows = within(screen.getByRole('table', { name: 'Usage of each coupon' }));
    const row = within(rows.getByRole('row', { name: /SAVE50/ }));
    for (const text of ['1,284', '₹64,200', '₹5,21,304', '₹406', '38']) {
      expect(row.getByText(text)).toBeVisible();
    }
    expect(screen.getByText('2 coupons, only those used in these days')).toBeVisible();
  });

  it('sends the days and the place, and refuses more than 90 days', async () => {
    const sent = open();
    const report = `${COUPONS}/report`;
    await userEvent.selectOptions(
      await screen.findByRole('combobox', { name: 'Ordered' }),
      'today'
    );
    await waitFor(() => expect(last(sent, report).get('from')).toBe('2026-12-28'));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Where' }), 'city:blr');
    await waitFor(() => expect(last(sent, report).get('city_id')).toBe('blr'));
  });

  it('shows no numbers for days that are too long', async () => {
    const sent = open('?range=custom&from=2026-09-01&to=2026-12-27');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Pick 90 days or less. This is 118 days.'
    );
    expect(sent.some(({ path }) => path === `${COUPONS}/report`)).toBe(false);
  });

  it('opens one coupon with its orders, and only those given back', async () => {
    const sent = open();
    const rows = within(await screen.findByRole('table', { name: 'Usage of each coupon' }));
    await userEvent.click(await rows.findByRole('button', { name: 'SAVE50' }));
    expect(await screen.findByRole('heading', { name: 'Uses of SAVE50' })).toBeVisible();
    expect(screen.getByText(/1,284 of 5,000 used/)).toBeVisible();
    const orders = within(await screen.findByRole('table', { name: 'Orders with this coupon' }));
    expect(await orders.findByRole('link', { name: 'KM-2612-004812' })).toHaveAttribute(
      'href',
      '/dashboard/orders/o1'
    );
    expect(orders.getByText('No name')).toBeVisible();
    await userEvent.click(screen.getByRole('tab', { name: 'Given back 1' }));
    await waitFor(() =>
      expect(last(sent, `${COUPONS}/c-save50/uses`).get('status')).toBe('given_back')
    );
    await waitFor(() => expect(screen.queryByText('KM-2612-004812')).toBeNull());
  });

  it('writes order numbers as text without the right to open orders', async () => {
    open('?coupon=c-save50', { abilities: { canOpenOrders: false } });
    const orders = within(await screen.findByRole('table', { name: 'Orders with this coupon' }));
    expect(await orders.findByText('KM-2612-004812')).toBeVisible();
    expect(orders.queryByRole('link')).toBeNull();
  });

  it('tells "never used" from "not in these days"', async () => {
    open('?coupon=c-newyear100');
    expect(await screen.findByText('Nobody has used it yet')).toBeVisible();
    expect(screen.getByText('NEWYEAR100 starts on 31 December, 18:00.')).toBeVisible();
  });

  it('offers the last 30 days when nothing was used today', async () => {
    open('?range=today', {
      routes: {
        [`GET ${COUPONS}/report`]: ({ search: query }) => ({
          body: usageReport(query.get('from') ? [] : undefined)
        })
      }
    });
    expect(await screen.findByText('No coupon was used today')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Show last 30 days' }));
    const rows = within(await screen.findByRole('table', { name: 'Usage of each coupon' }));
    expect(await rows.findByRole('button', { name: 'FRESH20' })).toBeVisible();
  });

  it('tells a city head whose orders these are, and keeps the filters after an error', async () => {
    open('', {
      abilities: { allCities: false },
      routes: {
        'GET /stores': { body: paged(sampleStores.slice(0, 2)) },
        [`GET ${COUPONS}/report`]: { status: 500, body: { request_id: '5b7e-20c4' } }
      }
    });
    expect(await screen.findByText('You see orders of Bengaluru.')).toBeVisible();
    expect(await screen.findByText(/Couldn't load the report/)).toHaveTextContent('5b7e-20c4');
    expect(screen.getByRole('combobox', { name: 'Ordered' })).toBeVisible();
  });
});
