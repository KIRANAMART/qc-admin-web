import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { allProductAbilities, product, productViewOnly } from '../test-utils';
import type { Product, ProductAbilities } from '../types';
import { ProductPage } from './product-page';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const GET = 'GET /catalog/products/PR-000482';
const show = (abilities: ProductAbilities = allProductAbilities) =>
  renderWithQuery(<ProductPage id='PR-000482' abilities={abilities} />);
const load = (overrides: Partial<Product> = {}) =>
  fakeBackend({ [GET]: { body: { data: product(overrides) } } });

describe('ProductPage (CAT-W2.3)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    router.push.mockClear();
  });

  it('shows everything about an active product', async () => {
    load();
    show();
    expect(screen.getByRole('status', { name: 'Loading product' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Amul Toned Milk' })).toBeInTheDocument();
    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('500 ml₹28.00PR-000482-18901262010016Active');
    expect(screen.getByText('3 days')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bread' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/tax?class=bread'
    );
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/products/PR-000482/edit'
    );
    expect(screen.queryByText(/Customers don't see it/)).not.toBeInTheDocument();
  });

  it('a draft links to each missing field and can not be made active yet', async () => {
    load({
      status: 'draft',
      tax_class: null,
      missing: [
        { field: 'tax_class_id', message: 'Pick a tax class.' },
        { field: 'pack_sizes.1.mrp_paise', message: 'Needed' }
      ]
    });
    show();
    expect(await screen.findByText('Not ready to sell.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'MRP' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/products/PR-000482/edit?field=pack_sizes.1.mrp_paise'
    );
    expect(screen.getByRole('button', { name: 'Make active' })).toBeDisabled();
    expect(screen.getByText('Missing')).toBeInTheDocument();
  });

  it('says who hid it and shows it again', async () => {
    const sent = fakeBackend({
      [GET]: { body: { data: product({ status: 'hidden', hidden_because: 'hidden' }) } },
      'POST /catalog/products/p-milk/activate': { body: { data: product() } }
    });
    show();
    expect(await screen.findByText(/Hidden by Ravi Kumar on 19 Dec/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show again' }));
    await waitFor(() => expect(sent.some(({ path }) => path.endsWith('/activate'))).toBe(true));
  });

  it('an active product with a hidden brand says so', async () => {
    load({ hidden_because: 'brand' });
    show();
    expect(await screen.findByText(/because the brand Amul is hidden/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open brand' })).toBeInTheDocument();
  });

  it('opens images large; the arrow keys move', async () => {
    load();
    show();
    await userEvent.click(await screen.findByRole('button', { name: 'Open image 1' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Image 1 of 2');
    await userEvent.keyboard('{ArrowRight}');
    expect(dialog).toHaveTextContent('Image 2 of 2');
    await userEvent.keyboard('{ArrowRight}');
    expect(dialog).toHaveTextContent('Image 2 of 2');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('a loose item has no label and no barcode', async () => {
    load({ sold_as: 'loose' });
    show();
    expect(await screen.findByRole('columnheader', { name: 'Highest price' })).toBeInTheDocument();
    expect(screen.queryByText('Label details')).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Barcode' })).not.toBeInTheDocument();
  });

  it('view only has no Edit; not found and load error have a way back', async () => {
    load();
    const { unmount } = show(productViewOnly);
    await screen.findByRole('heading', { name: 'Amul Toned Milk' });
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Bread' })).not.toBeInTheDocument();
    unmount();
    fakeBackend({});
    const second = show();
    expect(await screen.findByText('Product not found')).toBeInTheDocument();
    second.unmount();
    fakeBackend({ [GET]: { status: 500, body: { status: 500 } } });
    show();
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to products' })).toBeInTheDocument();
  });
});
