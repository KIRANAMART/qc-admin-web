import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MapAdapterProvider } from '@/features/maps/components/map-adapter-provider';
import type { MapConfig } from '@/features/maps/lib/provider';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  allAbilities,
  fourPeople,
  inDays,
  newVendor,
  suspendedVendor,
  threeLocations,
  vendor,
  vendorPerson
} from '../test-utils';
import type { Vendor, VendorAbilities } from '../types';
import { AreasTab } from './areas-tab';
import { LocationsTab } from './locations-tab';
import { ProfileTab } from './profile-tab';
import { StaffTab } from './staff-tab';
import { VendorShell } from './vendor-shell';

const router = { push: vi.fn() };
let segment: string | null = null;
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSelectedLayoutSegment: () => segment
}));
const toastFn = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: toastFn
}));

const ONE = 'GET /partners/vendors/v1';
const TABS = {
  profile: <ProfileTab />,
  locations: <LocationsTab />,
  areas: <AreasTab />,
  staff: <StaffTab />
};

function open(
  tab: keyof typeof TABS,
  data: Vendor,
  {
    abilities = {},
    routes = {},
    searchParams = '',
    map = { provider: 'fake', addressSearch: false }
  }: {
    abilities?: Partial<VendorAbilities>;
    routes?: Parameters<typeof fakeBackend>[0];
    searchParams?: string;
    map?: MapConfig;
  } = {}
) {
  segment = tab === 'profile' ? null : tab;
  const sent = fakeBackend({
    [ONE]: { body: { data } },
    'GET /partners/vendors/v1/locations': { body: { data: threeLocations } },
    'GET /partners/vendors/v1/staff': { body: { data: fourPeople } },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <MapAdapterProvider config={map}>
        <VendorShell id='v1' abilities={{ ...allAbilities, ...abilities }}>
          {TABS[tab] as ReactNode}
        </VendorShell>
      </MapAdapterProvider>
    </NuqsTestingAdapter>
  );
  return sent;
}

describe('vendor page (VND-W2.2)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('profile: details, licence warning, bank number on demand, history', async () => {
    const { business } = vendor();
    const sent = open(
      'profile',
      vendor({ business: { ...business, fssai_valid_until: inDays(24) } }),
      {
        routes: {
          'POST /partners/vendors/v1/reveal-bank-account': {
            body: { data: { account_number: '50100012347788' } }
          }
        }
      }
    );
    expect(screen.getByRole('status', { name: 'Loading vendor' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Jayanagar Fresh' })).toBeInTheDocument();
    expect(screen.getByText('VN-000012 · Bengaluru · Own delivery')).toBeInTheDocument();
    expect(screen.getByText('Grocery, Dairy')).toBeInTheDocument();
    expect(screen.getByText('Licence ends in 24 days')).toBeInTheDocument();
    expect(screen.getByText('shop phone')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See all' })).toHaveAttribute(
      'href',
      '/dashboard/access/audit?range=30d&record=v1'
    );
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      '/dashboard/partners/vendors/v1/edit'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show the account number' }));
    expect(await screen.findByText('50100012347788')).toBeInTheDocument();
    // Opening the page is audited: one load only.
    expect(sent.filter((req) => req.path === '/partners/vendors/v1')).toHaveLength(1);
  });

  it('view only and masked: no buttons, no Show, no application link, no location tabs', async () => {
    open('profile', vendor({ private_masked: true }), {
      abilities: {
        canEdit: false,
        canSwitch: false,
        canViewApplications: false,
        canViewLocations: false,
        canViewHistory: false
      }
    });
    await screen.findByRole('heading', { name: 'Jayanagar Fresh' });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    const tabs = within(screen.getByRole('navigation', { name: 'Vendor pages' }));
    expect(tabs.getAllByRole('link').map((link) => link.textContent)).toEqual(['Profile', 'Staff']);
    expect(screen.getByText('VA-000058').tagName).not.toBe('A');
  });

  it('a new vendor shows what is missing', async () => {
    open('profile', newVendor());
    await screen.findByText('Ready to sell');
    expect(screen.getAllByRole('img', { name: 'Missing' })).toHaveLength(2);
    expect(screen.getByText('Invite expired')).toBeInTheDocument();
  });

  it('suspended: banner on the page, and Reactivate shows the new state at once', async () => {
    const sent = open('profile', suspendedVendor({ open_orders: 1, licence_ends_on: inDays(-3) }), {
      routes: { 'POST /partners/vendors/v1/reactivate': { body: { data: vendor() } } }
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Suspended by Ravi Kumar, 22 Dec 2026.*Food safety.*1 order is still open/
    );
    await userEvent.click(screen.getByRole('button', { name: 'Reactivate' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Licence ended 3 days ago.')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Reactivate vendor' }));
    expect(await screen.findByRole('button', { name: 'Suspend' })).toBeInTheDocument();
    expect(screen.queryByText(/^Suspended by/)).not.toBeInTheDocument();
    expect(sent.at(-1)).toMatchObject({ method: 'POST', body: { note: null } });
  });

  it('a failed suspend stays in the dialog with the request id', async () => {
    open('profile', vendor(), { routes: { 'POST /partners/vendors/v1/suspend': { status: 500 } } });
    await userEvent.click(await screen.findByRole('button', { name: 'Suspend' }));
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('combobox', { name: /Reason/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'Food safety' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Suspend vendor' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent(
      "Couldn't suspend the vendor. Nothing has changed, try again. Request id req_test."
    );
  });

  it('not found and load error', async () => {
    open('profile', vendor(), { routes: { [ONE]: { status: 404 } } });
    expect(await screen.findByText('Vendor not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to vendors' })).toBeInTheDocument();
  });

  it('a server error can be retried', async () => {
    let fail = true;
    open('profile', vendor(), {
      routes: { [ONE]: () => (fail ? { status: 500 } : { body: { data: vendor() } }) }
    });
    expect(await screen.findByText(/Couldn't load this vendor/)).toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { name: 'Jayanagar Fresh' })).toBeInTheDocument();
  });

  it('locations: the name opens the details, a link opens them directly', async () => {
    open('locations', vendor());
    const table = within(await screen.findByRole('table', { name: 'Locations' }));
    expect(
      screen.getByText(/3 locations: 1 open, 1 closed, 1 in setup\. Only the vendor/)
    ).toBeInTheDocument();
    expect(table.getAllByText('Not set')).toHaveLength(2);
    await userEvent.click(table.getByRole('button', { name: 'Jayanagar 4th Block' }));
    const details = within(await screen.findByRole('dialog'));
    expect(details.getByRole('img', { name: 'Map of Jayanagar 4th Block' })).toBeInTheDocument();
    expect(details.getByText('Mon to Sat')).toBeInTheDocument();
    expect(details.getByText('26 Jan 2027, Republic Day')).toBeInTheDocument();
    await userEvent.click(details.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('a link to a removed location says so', async () => {
    open('locations', vendor(), { searchParams: '?location=gone' });
    expect(await screen.findByText('Location not found')).toBeInTheDocument();
  });

  it('no locations yet', async () => {
    open('locations', newVendor(), {
      routes: { 'GET /partners/vendors/v1/locations': { body: { data: [] } } }
    });
    expect(await screen.findByText('No locations yet')).toBeInTheDocument();
  });

  it('delivery areas: a map plus the same as text', async () => {
    open('areas', vendor());
    const map = await screen.findByRole('img', { name: 'Delivery areas of Jayanagar Fresh' });
    expect(within(map).getByText('JP Nagar, 2.5 km, closed')).toBeInTheDocument();
    const list = within(screen.getByRole('list', { name: 'Delivery areas' }));
    expect(list.getByText('3 km around the shop, in 45 min')).toBeInTheDocument();
    expect(list.getByText('No radius yet, not on the map')).toBeInTheDocument();
  });

  it('delivery areas without a map provider: only the list', async () => {
    open('areas', vendor(), { map: { provider: 'none', addressSearch: false } });
    expect(await screen.findByRole('list', { name: 'Delivery areas' })).toBeInTheDocument();
    expect(screen.getByText(/The map is not available/)).toBeInTheDocument();
  });

  it('dark store stock has no area of its own, and asks nothing', async () => {
    const { business } = vendor();
    const sent = open(
      'areas',
      vendor({ business: { ...business, delivery_mode: 'dark_store_stock' } })
    );
    expect(await screen.findByText('Delivered from our dark stores')).toBeInTheDocument();
    expect(sent).toHaveLength(1);
  });

  it('staff: read only, and a new link for an owner whose invite ran out', async () => {
    const invited = newVendor();
    const owner = { ...invited.owner!, invite_expired: false };
    let people = [vendorPerson({ name: 'Lakshmi Rao', status: 'invited', invite_expired: true })];
    open('staff', invited, {
      routes: {
        'GET /partners/vendors/v1/staff': () => ({ body: { data: people } }),
        'POST /partners/vendors/v1/resend-owner-invite': () => {
          people = [{ ...people[0]!, invite_expired: false }];
          return { body: { data: { ...invited, owner } } };
        }
      }
    });
    expect(await screen.findByText(/1 person, 0 active/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Send new link' }));
    await waitFor(() =>
      expect(toastFn.success).toHaveBeenCalledWith(
        'New link sent to Lakshmi Rao. It works 48 hours.'
      )
    );
    expect(screen.queryByRole('button', { name: 'Send new link' })).not.toBeInTheDocument();
    expect((await screen.findAllByText('Invited')).length).toBeGreaterThan(0);
  });

  it('staff list with roles and logins', async () => {
    open('staff', vendor());
    const table = within(await screen.findByRole('table', { name: 'Staff' }));
    expect(screen.getByText(/4 people, 3 active/)).toBeInTheDocument();
    expect(table.getByRole('row', { name: /Suresh B Packer .* Off/ })).toBeInTheDocument();
  });
});
