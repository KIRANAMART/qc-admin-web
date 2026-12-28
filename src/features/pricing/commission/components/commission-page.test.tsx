import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { paged } from '@/features/catalog-masters/test-utils';
import { cityPage } from '@/features/cities/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { vendorPage, vendorRow } from '@/features/vendors/test-utils';
import {
  changes,
  defaultRate,
  mayCommission,
  rateChange,
  sampleRates,
  vendorRate,
  versionConflict
} from '../../settings/test-utils';
import type { CommissionAbilities } from '../../types';
import { CommissionPage } from './commission-page';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const RATES = '/pricing/commission/vendor-rates';
const freshFarm = vendorRate({
  vendor_id: 'v19',
  vendor_number: 'VN-000019',
  vendor_name: 'Fresh Farm Direct',
  own: false,
  percent: 12,
  version: 0,
  changed_by_name: null,
  changed_at: null
});

function open(
  search = '',
  {
    abilities = {},
    routes = {}
  }: {
    abilities?: Partial<CommissionAbilities>;
    routes?: Parameters<typeof fakeBackend>[0];
  } = {}
) {
  const sent = fakeBackend({
    'GET /pricing/commission': { body: { data: defaultRate() } },
    [`GET ${RATES}`]: { body: paged(sampleRates()) },
    [`GET ${RATES}/v12`]: { body: { data: vendorRate() } },
    [`GET ${RATES}/v19`]: { body: { data: freshFarm } },
    'GET /pricing/commission/history': { body: changes([rateChange()]) },
    'GET /stores/cities': { body: cityPage([]) },
    'GET /partners/vendors': {
      body: vendorPage([
        vendorRow({ id: 'v12', number: 'VN-000012', shop_name: 'Sri Lakshmi Stores' }),
        vendorRow({ id: 'v19', number: 'VN-000019', shop_name: 'Fresh Farm Direct' })
      ])
    },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <CommissionPage abilities={{ ...mayCommission, ...abilities }} />
    </NuqsTestingAdapter>
  );
  return sent;
}

const panel = async (name: RegExp | string) => within(await screen.findByRole('dialog', { name }));
const table = async () =>
  within(await screen.findByRole('table', { name: 'Vendors with their own rate' }));
const menu = async (vendor: string) =>
  userEvent.click(await (await table()).findByRole('button', { name: `Actions for ${vendor}` }));
const writes = (sent: ReturnType<typeof fakeBackend>) =>
  sent.filter(({ method }) => method !== 'GET');
const pick = async (vendor: string) => {
  const form = await panel('Add vendor rate');
  await userEvent.click(form.getByRole('combobox'));
  await userEvent.click(await screen.findByRole('option', { name: new RegExp(vendor) }));
  return form;
};

beforeAll(() => {
  // The search picker measures its list; jsdom can't.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});

describe('CommissionPage (PRC-W2.3)', () => {
  it('shows the default, what a vendor keeps, and the vendors that differ', async () => {
    open();
    expect(await screen.findByText(/used by 28 vendors/)).toBeVisible();
    expect(screen.getByText('₹429.20')).toBeVisible();
    const rows = await table();
    expect(await rows.findByText('14.5%')).toBeVisible();
    expect(rows.getByText('Suspended')).toBeVisible();
    expect(screen.getByText('2 vendors with their own rate')).toBeVisible();
  });

  it('changes the default after saying whom it touches', async () => {
    const sent = open('', {
      routes: { 'PUT /pricing/commission/default': { body: { data: defaultRate() } } }
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Change the default rate' }));
    const form = await panel('Change default rate');
    expect(form.getByText('28 vendors use the default.')).toBeVisible();
    expect(form.getByText(/3 vendors have their own rate and stay/)).toBeVisible();
    const save = form.getByRole('button', { name: 'Save default rate' });
    expect(save).toBeDisabled();
    const percent = form.getByRole('textbox', { name: /Commission/ });
    await userEvent.clear(percent);
    await userEvent.type(percent, '55');
    await userEvent.click(save);
    expect(await form.findByText('Enter 0 to 50, up to 2 decimals')).toBeVisible();
    await userEvent.clear(percent);
    await userEvent.type(percent, '10.5');
    expect(form.getByText('With the saved rate: ₹429.20')).toBeVisible();
    await userEvent.click(save);
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toEqual({ percent: 10.5, version: 2, note: null });
  });

  it('adds a rate for a vendor that is picked from the search', async () => {
    const sent = open('?rate=new', {
      routes: { [`PUT ${RATES}/v19`]: { body: { data: freshFarm } } }
    });
    const empty = await panel('Add vendor rate');
    await userEvent.click(empty.getByRole('button', { name: 'Save rate' }));
    expect(await empty.findByText('Pick a vendor')).toBeVisible();
    expect(empty.getByText('Enter 0 to 50, up to 2 decimals')).toBeVisible();

    const form = await pick('Fresh Farm Direct');
    await userEvent.type(form.getByRole('textbox', { name: /Commission/ }), '9');
    await userEvent.click(form.getByRole('button', { name: 'Save rate' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]).toMatchObject({
      path: `${RATES}/v19`,
      body: { percent: 9, version: 0, note: null }
    });
  });

  it('sends the admin to the rate that a vendor already has', async () => {
    open('?rate=new');
    const form = await pick('Sri Lakshmi Stores');
    expect(await form.findByText('This vendor already has an own rate of 8%.')).toBeVisible();
    expect(form.getByRole('button', { name: 'Save rate' })).toBeDisabled();
    await userEvent.click(form.getByRole('button', { name: 'Open Sri Lakshmi Stores' }));
    const change = await panel('Change vendor rate');
    expect(await change.findByRole('textbox', { name: /Commission/ })).toHaveValue('8');
  });

  it('warns about 0% and about the same rate as the default', async () => {
    open('?rate=v19');
    const form = await panel('Add vendor rate');
    const percent = await form.findByRole('textbox', { name: /Commission/ });
    await userEvent.type(percent, '0');
    expect(form.getByText('We earn nothing on this vendor.')).toBeVisible();
    await userEvent.clear(percent);
    await userEvent.type(percent, '12');
    expect(form.getByText('Same as the default today.')).toBeVisible();
    expect(form.getByRole('button', { name: 'Save rate' })).toBeEnabled();
  });

  it('a refused save (403) and a conflict both keep the typed rate', async () => {
    const answers = [
      { status: 403, body: { status: 403, code: 'FORBIDDEN', detail: 'Not allowed.' } },
      versionConflict
    ];
    open('?rate=v12', { routes: { [`PUT ${RATES}/v12`]: () => answers.shift() } });
    const form = await panel('Change vendor rate');
    const percent = await form.findByRole('textbox', { name: /Commission/ });
    await userEvent.clear(percent);
    await userEvent.type(percent, '9.5');
    await userEvent.click(form.getByRole('button', { name: 'Save rate' }));
    expect(await form.findByText(/Not allowed\./)).toBeVisible();
    await userEvent.click(form.getByRole('button', { name: 'Save rate' }));
    expect(await form.findByText(/Ravi Kumar changed this rate/)).toBeVisible();
    expect(percent).toHaveValue('9.5');
  });

  it('puts a vendor back on the default', async () => {
    const sent = open('', {
      routes: { [`POST ${RATES}/v12/remove`]: { body: { data: vendorRate() } } }
    });
    await menu('Sri Lakshmi Stores');
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Back to the default' }));
    const question = await panel('Back to the default rate?');
    await userEvent.type(question.getByRole('textbox', { name: 'Note' }), 'Offer ended');
    await userEvent.click(question.getByRole('button', { name: 'Use the default' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toEqual({ version: 3, note: 'Offer ended' });
  });

  it('shows the history of one vendor', async () => {
    const sent = open();
    await menu('Sri Lakshmi Stores');
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Change history' }));
    const history = await panel('Change history');
    expect(await history.findByText('Sri Lakshmi Stores 12% → 8%')).toBeVisible();
    expect(sent.at(-1)!.search.get('vendor_id')).toBe('v12');
  });

  it('view only: looks at rates and history', async () => {
    open('', { abilities: { canEdit: false, canViewVendors: false } });
    await menu('Sri Lakshmi Stores');
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual([
      'Change history'
    ]);
    expect(screen.queryByRole('button', { name: /Add vendor rate|Change the default/ })).toBeNull();
  });

  it('says it when the role can’t search vendors', async () => {
    const sent = open('?rate=new', { abilities: { canViewVendors: false } });
    const form = await panel('Add vendor rate');
    expect(form.getByText('Your role can’t look up vendors.')).toBeVisible();
    expect(sent.some(({ path }) => path === '/partners/vendors')).toBe(false);
  });

  it.each([
    [{ vendors: 0, vendors_on_default: 0 }, 'No vendors yet'],
    [{ vendors: 31, vendors_on_default: 31 }, 'Every vendor uses the default']
  ])('has a text for an empty list: %o', async (counts, title) => {
    open('', {
      routes: {
        'GET /pricing/commission': { body: { data: defaultRate(counts) } },
        [`GET ${RATES}`]: { body: paged([]) }
      }
    });
    expect(await screen.findByRole('heading', { name: title })).toBeVisible();
  });

  it('says why a vendor is missing from the search', async () => {
    open('?q=dragon', { routes: { [`GET ${RATES}`]: { body: paged([]) } } });
    expect(await screen.findByRole('heading', { name: 'No vendors match' })).toBeVisible();
  });

  it('shows why the rates could not be loaded', async () => {
    open('', { routes: { 'GET /pricing/commission': { status: 500 } } });
    expect(await screen.findByText(/load the commission rates/)).toBeVisible();
  });
});
