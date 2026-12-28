import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { paged } from '@/features/catalog-masters/test-utils';
import { indiranagar } from '@/features/pricing/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { mayBuyAll, pharma, supplier, supplierDetail, supplierPage } from '../../buying-test-utils';
import { SupplierCreate } from './supplier-create';
import { SupplierEdit } from './supplier-edit';
import { SuppliersPage } from './suppliers-page';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
beforeEach(() => push.mockClear());

const PATH = '/inventory/suppliers';
const { city } = indiranagar;

function open(page: ReactElement, routes: Parameters<typeof fakeBackend>[0] = {}) {
  const sent = fakeBackend({
    'GET /stores/cities': { body: paged([city]) },
    [`GET ${PATH}`]: { body: supplierPage() },
    [`GET ${PATH}/sup1`]: { body: { data: supplierDetail() } },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter hasMemory>
      {page}
      <Toaster />
    </NuqsTestingAdapter>
  );
  return sent;
}

async function fillIn() {
  const type = async (name: RegExp, text: string) => {
    const box = await screen.findByRole('textbox', { name });
    await userEvent.clear(box);
    await userEvent.type(box, text);
  };
  await type(/^Name(?! on)/, 'Nandi Distributors');
  await type(/^GSTIN/, '29aakfm4821c1zd');
  await userEvent.click(screen.getByRole('checkbox', { name: 'Other goods' }));
  await userEvent.click(screen.getByRole('checkbox', { name: 'Food' }));
  await type(/^Contact person/, 'Suresh Gowda');
  await type(/^Mobile/, '98450 00102');
}

describe('suppliers (INV-W2.1)', () => {
  it('lists them, and says which licence ended', async () => {
    open(<SuppliersPage abilities={mayBuyAll} />);
    const table = within(await screen.findByRole('table', { name: 'Suppliers' }));
    expect(await table.findByRole('link', { name: 'Nandi Distributors' })).toHaveAttribute(
      'href',
      '/dashboard/inventory/suppliers/sup1'
    );
    const row = within(table.getByRole('row', { name: /Sanjeevani/ }));
    expect(row.getByText(/Drug licence/)).toBeVisible();
  });

  it('shows what is missing before anything is sent', async () => {
    const sent = open(<SupplierCreate abilities={mayBuyAll} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add supplier' }));
    expect(await screen.findByText('Some fields need a correction.')).toBeVisible();
    expect(screen.getByRole('textbox', { name: /^Name(?! on)/ })).toHaveFocus();
    expect(sent.some(({ method }) => method === 'POST')).toBe(false);
  });

  it('adds one, in the only city of the person', async () => {
    const sent = open(<SupplierCreate abilities={mayBuyAll} />, {
      [`POST ${PATH}`]: { status: 201, body: { data: supplier() } }
    });
    await fillIn();
    await userEvent.click(screen.getByRole('button', { name: 'Add supplier' }));
    expect(await screen.findByText('Nandi Distributors is added')).toBeVisible();
    expect(sent.find(({ method }) => method === 'POST')!.body).toMatchObject({
      name: 'Nandi Distributors',
      gstin: '29AAKFM4821C1ZD',
      sells: ['other'],
      fssai_number: null,
      phone: '+919845000102',
      payment_days: 0,
      city_ids: [city.id]
    });
    expect(push).toHaveBeenCalledWith('/dashboard/inventory/suppliers');
  });

  it('opens the one that has this GSTIN already', async () => {
    open(<SupplierCreate abilities={mayBuyAll} />, {
      [`POST ${PATH}`]: {
        status: 409,
        body: {
          status: 409,
          code: 'SUPPLIER_EXISTS',
          detail: 'There already',
          supplier: { id: 'sup2', number: 'SUP-0015', name: pharma.name }
        }
      }
    });
    await fillIn();
    await userEvent.click(screen.getByRole('button', { name: 'Add supplier' }));
    expect(await screen.findByText(/This supplier is there already/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open it' })).toHaveAttribute(
      'href',
      '/dashboard/inventory/suppliers/sup2'
    );
    expect(screen.getByRole('textbox', { name: /^GSTIN/ })).toBeInvalid();
  });

  it('edits with the same form and the version that was loaded', async () => {
    const sent = open(<SupplierEdit id='sup1' abilities={mayBuyAll} />, {
      [`PUT ${PATH}/sup1`]: { body: { data: supplier({ contact_name: 'Meena' }) } }
    });
    const contact = await screen.findByRole('textbox', { name: /^Contact person/ });
    expect(contact).toHaveValue('Suresh Gowda');
    await userEvent.clear(contact);
    await userEvent.type(contact, 'Meena');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Nandi Distributors is saved')).toBeVisible();
    expect(sent.find(({ method }) => method === 'PUT')!.body).toMatchObject({
      contact_name: 'Meena',
      payment_days: 15,
      version: 3
    });
  });
});
