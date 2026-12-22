import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { vendor } from '../test-utils';
import type { Vendor } from '../types';
import { VendorEdit } from './vendor-edit';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
const toastFn = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: toastFn
}));

const PATH = '/partners/vendors/v1';
const field = (name: RegExp) => screen.getByRole('textbox', { name });
const save = () => screen.getByRole('button', { name: 'Save changes' });
const problem = (status: number, code: string, rest: object = {}) => ({
  status,
  body: { status, code, detail: 'Text from the backend.', ...rest }
});
const retype = async (name: RegExp, text: string) => {
  await userEvent.clear(field(name));
  if (text) await userEvent.type(field(name), text);
};

async function open(
  data: Vendor = vendor(),
  patch: Parameters<typeof fakeBackend>[0][string] = {}
) {
  const sent = fakeBackend({ [`GET ${PATH}`]: { body: { data } }, [`PATCH ${PATH}`]: patch });
  renderWithQuery(<VendorEdit id='v1' />);
  await screen.findByRole('form', { name: 'Edit Jayanagar Fresh' });
  return sent;
}

describe('VendorForm (VND-W2.3)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('saves the changed fields with the loaded version', async () => {
    const saved = vendor({ business: { ...vendor().business, shop_name: 'Jayanagar Daily' } });
    const sent = await open(vendor(), { body: { data: saved } });
    expect(save()).toBeDisabled();
    expect(screen.getByText('29PQRSX5678K1Z2')).toBeInTheDocument();
    await retype(/Shop name/, 'Jayanagar Daily');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Frozen' }));
    await userEvent.click(save());
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/dashboard/partners/vendors/v1'));
    expect(sent.at(-1)?.body).toEqual({
      shop_name: 'Jayanagar Daily',
      sells: ['grocery', 'dairy', 'frozen'],
      contact_phone: '+918000000012',
      contact_email: 'hello@example.test',
      delivery_mode: 'own_delivery',
      version: 4
    });
    expect(toastFn.success).toHaveBeenCalledWith('Jayanagar Daily updated');
  });

  it('names what is wrong, focuses the first field and sends nothing', async () => {
    const sent = await open();
    await retype(/Shop name/, 'J');
    await retype(/Phone/, '80000');
    await retype(/Email/, 'hello@');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Grocery' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Dairy' }));
    await userEvent.click(save());
    for (const text of [
      'Enter 2 to 60 letters',
      'Pick at least one',
      'Enter a 10 digit number',
      'Enter a full email address'
    ]) {
      expect(await screen.findByText(text)).toBeInTheDocument();
    }
    await waitFor(() => expect(field(/Shop name/)).toHaveFocus());
    expect(sent.some((req) => req.method === 'PATCH')).toBe(false);
  });

  it('asks before the delivery changes', async () => {
    const sent = await open(vendor(), { body: { data: vendor() } });
    await userEvent.click(screen.getByRole('radio', { name: 'Company delivery' }));
    await userEvent.click(save());
    let dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Change to Company delivery?')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    expect(sent.some((req) => req.method === 'PATCH')).toBe(false);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(save());
    dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Change delivery' }));
    await waitFor(() => expect(router.push).toHaveBeenCalled());
    expect(sent.at(-1)?.body).toMatchObject({ delivery_mode: 'company_delivery' });
  });

  it('delivery is locked while orders are open', async () => {
    await open(vendor({ open_orders: 2 }));
    expect(screen.getByText("Can't change now: 2 orders are still open.")).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Company delivery' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });

  it('shows the messages of the backend on their fields, then lets you save again', async () => {
    let first = true;
    await open(vendor(), () => {
      if (!first) return { body: { data: vendor() } };
      first = false;
      return problem(400, 'VALIDATION_FAILED', {
        errors: [
          { field: 'shop_name', message: 'This city already has a vendor with this name.' },
          { field: 'sells', message: 'Basic medicines need a valid drug licence.' }
        ]
      });
    });
    await retype(/Shop name/, 'Daily Needs');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Basic medicines' }));
    await userEvent.click(save());
    expect(await screen.findByText('Basic medicines need a valid drug licence.')).toBeVisible();
    expect(screen.getByText('This city already has a vendor with this name.')).toBeVisible();
    expect(field(/Shop name/)).toHaveValue('Daily Needs');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Basic medicines' }));
    await userEvent.click(save());
    await waitFor(() => expect(router.push).toHaveBeenCalled());
  });

  it('orders that arrived meanwhile block the delivery change', async () => {
    await open(vendor(), problem(409, 'VENDOR_HAS_OPEN_ORDERS'));
    await userEvent.click(screen.getByRole('radio', { name: 'Dark store stock' }));
    await userEvent.click(save());
    await userEvent.click(await screen.findByRole('button', { name: 'Change delivery' }));
    expect(await screen.findByText('Text from the backend.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('someone else saved first: saving is off until Reload', async () => {
    vi.stubGlobal('confirm', () => true);
    const sent = await open(vendor(), problem(409, 'VENDOR_VERSION_CONFLICT'));
    await retype(/Shop name/, 'Mine');
    await userEvent.click(save());
    expect(await screen.findByText('Someone else updated this vendor.')).toBeInTheDocument();
    expect(save()).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    await waitFor(() => expect(field(/Shop name/)).toHaveValue('Jayanagar Fresh'));
    expect(sent.filter((req) => req.method === 'GET')).toHaveLength(2);
  });
});
