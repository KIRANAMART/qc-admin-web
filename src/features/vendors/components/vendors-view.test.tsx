import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cityPage } from '@/features/cities/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { bengaluru, pune } from '@/features/stores/test-utils';
import { page as applicationPage } from '@/features/vendor-applications/test-utils';
import {
  allAbilities,
  suspendedRow,
  suspendedVendor,
  vendor,
  vendorPage,
  vendorRow
} from '../test-utils';
import type { VendorAbilities } from '../types';
import { VendorsView } from './vendors-view';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
const toastFn = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: toastFn
}));

const LIST = 'GET /partners/vendors';
const around = {
  'GET /stores/cities': { body: cityPage([bengaluru, pune]) },
  'GET /partners/applications': { body: applicationPage([], 4) }
};
const renderView = (abilities: Partial<VendorAbilities> = {}, searchParams = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <VendorsView abilities={{ ...allAbilities, ...abilities }} />
    </NuqsTestingAdapter>
  );
const table = () => screen.findByRole('table', { name: 'Vendors' });
/** Table and cards are both in jsdom; the first menu is the table's. */
async function pick(name: string, item: string) {
  await userEvent.click(
    (await screen.findAllByRole('button', { name: `Actions for ${name}` }))[0]!
  );
  await userEvent.click(await screen.findByRole('menuitem', { name: item }));
}

describe('VendorsView (VND-W2.1)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('shows vendors with what needs attention, and the applications that wait', async () => {
    fakeBackend({
      ...around,
      [LIST]: {
        body: vendorPage([
          vendorRow(),
          vendorRow({
            id: 'v2',
            shop_name: 'Sri Lakshmi Stores',
            locations: { total: 0, open: 0 },
            attention: 'no_location'
          }),
          suspendedRow({ id: 'v3', shop_name: 'Gokul Sweets' })
        ])
      }
    });
    renderView();
    expect(screen.getAllByTestId('vendor-skeleton').length).toBeGreaterThan(0);
    const rows = within(await table());
    expect(await rows.findByRole('link', { name: 'Jayanagar Fresh' })).toHaveAttribute(
      'href',
      '/dashboard/partners/vendors/v1'
    );
    expect(rows.getByRole('link', { name: 'Locations of Jayanagar Fresh: 3' })).toHaveAttribute(
      'href',
      '/dashboard/partners/vendors/v1/locations'
    );
    expect(rows.getByText('No location yet')).toBeInTheDocument();
    expect(rows.getByText('Food safety, 22 Dec')).toBeInTheDocument();
    expect(screen.getByText('3 vendors')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: '4 applications to review' })).toHaveAttribute(
      'href',
      '/dashboard/partners/vendors/onboarding'
    );
  });

  it('filters, sorts and clears through the URL', async () => {
    const sent = fakeBackend({
      ...around,
      [LIST]: (req) => ({
        body: vendorPage(req.search.get('status') ? [] : [vendorRow()])
      })
    });
    renderView({}, '?city=blr&mode=own_delivery');
    await screen.findAllByText('Jayanagar Fresh');
    const last = () => sent.filter((req) => req.path === '/partners/vendors').at(-1)!.search;
    expect(last().get('city_id')).toBe('blr');
    expect(last().get('delivery_mode')).toBe('own_delivery');

    await userEvent.click(screen.getByRole('button', { name: 'Joined' }));
    await waitFor(() => expect(last().get('sort')).toBe('joined'));
    await userEvent.click(screen.getByRole('button', { name: 'Joined' }));
    await waitFor(() => expect(last().get('direction')).toBe('desc'));

    await userEvent.selectOptions(screen.getByLabelText('Status'), 'suspended');
    expect(await screen.findByText('No vendors match')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!);
    await screen.findAllByText('Jayanagar Fresh');
    expect(last().has('city_id')).toBe(false);
    expect(last().has('status')).toBe(false);
  });

  it('before the first vendor: no search, only the way to the applications', async () => {
    fakeBackend({ ...around, [LIST]: { body: vendorPage([]) } });
    renderView();
    expect(await screen.findByText('No vendors yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Review applications' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Search vendors')).not.toBeInTheDocument();
  });

  it('shows the error with its request id and retries', async () => {
    let fail = true;
    fakeBackend({
      ...around,
      [LIST]: () => (fail ? { status: 500 } : { body: vendorPage([vendorRow()]) })
    });
    renderView();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load vendors. Request id req_test."
    );
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect((await screen.findAllByText('Jayanagar Fresh')).length).toBeGreaterThan(0);
  });

  it('view only: no City filter, no applications button and only View in the menu', async () => {
    const sent = fakeBackend({ [LIST]: { body: vendorPage([vendorRow()]) } });
    renderView({
      canEdit: false,
      canSwitch: false,
      canViewApplications: false,
      canViewLocations: false,
      canViewHistory: false,
      canViewCommission: false,
      canFilterCities: false
    });
    await screen.findAllByText('Jayanagar Fresh');
    expect(screen.queryByLabelText('City')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Locations of/ })).not.toBeInTheDocument();
    expect(sent.every((req) => req.path === '/partners/vendors')).toBe(true);
    await userEvent.click(screen.getAllByRole('button', { name: /^Actions for/ })[0]!);
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual([
      'View'
    ]);
  });

  it('suspends from the row menu: reason, open orders, note for Other', async () => {
    let row = vendorRow();
    const sent = fakeBackend({
      ...around,
      [LIST]: () => ({ body: vendorPage([row]) }),
      'GET /partners/vendors/v1': { body: { data: vendor({ open_orders: 2 }) } },
      'POST /partners/vendors/v1/suspend': () => {
        row = suspendedRow();
        return { body: { data: suspendedVendor() } };
      }
    });
    renderView();
    await pick('Jayanagar Fresh', 'Suspend');
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Suspend Jayanagar Fresh?')).toBeInTheDocument();
    expect(
      dialog.getByText('Products and all 3 locations are hidden from customers.')
    ).toBeInTheDocument();
    expect(await dialog.findByText('2 orders are still open.')).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'Suspend vendor' })).toBeDisabled();

    await userEvent.click(dialog.getByRole('combobox', { name: /Reason/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'Other' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Suspend vendor' }));
    expect(await dialog.findByText('Write a note when the reason is Other')).toBeInTheDocument();
    expect(sent.some((req) => req.method === 'POST')).toBe(false);

    await userEvent.type(dialog.getByLabelText(/Internal note/), 'Fight at the shop');
    await userEvent.click(dialog.getByRole('button', { name: 'Suspend vendor' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.find((req) => req.method === 'POST')?.body).toEqual({
      reason: 'other',
      note: 'Fight at the shop'
    });
    expect(toastFn.success).toHaveBeenCalledWith('Jayanagar Fresh is suspended');
    expect((await screen.findAllByText('Food safety, 22 Dec')).length).toBeGreaterThan(0);
  });

  it('someone else was first: the dialog closes and the list is loaded again', async () => {
    let row = suspendedRow();
    fakeBackend({
      ...around,
      [LIST]: () => ({ body: vendorPage([row]) }),
      'POST /partners/vendors/v1/reactivate': () => {
        row = vendorRow();
        return {
          status: 409,
          body: { status: 409, code: 'VENDOR_NOT_SUSPENDED', detail: 'Already active again.' }
        };
      }
    });
    renderView();
    await pick('Jayanagar Fresh', 'Reactivate');
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Food safety')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Reactivate vendor' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toastFn.error).toHaveBeenCalledWith('Already active again.');
    await waitFor(() => expect(screen.queryByText('Food safety, 22 Dec')).not.toBeInTheDocument());
  });
});
