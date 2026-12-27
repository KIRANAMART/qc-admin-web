import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  categoryList,
  paged,
  sampleBrands,
  sampleTaxClasses
} from '@/features/catalog-masters/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  allProductAbilities,
  formCategories,
  listItem,
  product,
  productViewOnly,
  sampleProducts
} from '../test-utils';
import type { ProductAbilities } from '../types';
import { ProductsView } from './products-view';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const LIST = 'GET /catalog/products';
const masters = {
  'GET /catalog/categories': { body: categoryList(formCategories) },
  'GET /catalog/brands': { body: paged(sampleBrands) },
  'GET /catalog/tax-classes/bread': { body: { data: sampleTaxClasses[2] } }
};
const show = (abilities: ProductAbilities = allProductAbilities, searchParams = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <ProductsView abilities={abilities} />
    </NuqsTestingAdapter>
  );
const table = () => within(screen.getByRole('table', { name: 'Products' }));

describe('ProductsView (CAT-W2.1)', () => {
  beforeAll(() => {
    // jsdom has neither; the search box of the filters needs both.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => router.push.mockClear());

  it('shows products with price, status and what a draft still needs', async () => {
    fakeBackend({ ...masters, [LIST]: { body: paged(sampleProducts) } });
    show();
    expect(await table().findByRole('link', { name: 'Amul Toned Milk' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/products/PR-000482'
    );
    expect(table().getAllByText('MRP from ₹28.00')).toHaveLength(2);
    expect(table().getByText('Missing: MRP, tax class')).toBeInTheDocument();
    expect(table().getByText('No brand')).toBeInTheDocument();
  });

  it('filters by brand, category and status in the URL and asks the backend', async () => {
    const sent = fakeBackend({
      ...masters,
      [LIST]: ({ search }) => ({ body: paged(search.get('status') ? [] : sampleProducts) })
    });
    show();
    await table().findByRole('link', { name: 'Amul Toned Milk' });
    await userEvent.click(screen.getByRole('combobox', { name: /^Brand/ }));
    await userEvent.click(await screen.findByRole('option', { name: /Britannia/ }));
    await userEvent.click(screen.getByRole('combobox', { name: /^Category/ }));
    await userEvent.type(await screen.findByRole('combobox', { name: /Search categor/ }), 'curd');
    await userEvent.click(await screen.findByRole('option', { name: /Curd and yoghurt/ }));
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'hidden');
    expect(await screen.findByText('No products match')).toBeInTheDocument();
    const last = sent.filter(({ path }) => path === '/catalog/products').at(-1)!;
    expect(Object.fromEntries(last.search)).toMatchObject({
      brand_id: 'britannia',
      category_id: 'curd',
      status: 'hidden',
      page: '1'
    });
  });

  it('shows only what one import saved, until the chip is taken off', async () => {
    const sent = fakeBackend({ ...masters, [LIST]: { body: paged(sampleProducts) } });
    show(allProductAbilities, '?import=f-31&brand=amul');
    await table().findByRole('link', { name: 'Amul Toned Milk' });
    const lists = () => sent.filter(({ path }) => path === '/catalog/products');
    expect(lists().at(-1)!.search.get('import_id')).toBe('f-31');
    // The export starts with the same filters.
    expect(screen.getByRole('link', { name: 'Import or export' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/import?panel=export&brand=amul'
    );
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Show all products, not only the imported ones'
      })
    );
    await waitFor(() => expect(lists().at(-1)!.search.get('import_id')).toBeNull());
  });

  it('a list without filters links to the page of files, not into the export', async () => {
    fakeBackend({ ...masters, [LIST]: { body: paged(sampleProducts) } });
    show();
    expect(await screen.findByRole('link', { name: 'Import or export' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/import'
    );
  });

  it('comes from a tax class with a chip that can be taken off', async () => {
    const sent = fakeBackend({ ...masters, [LIST]: { body: paged(sampleProducts) } });
    show(allProductAbilities, '?tax_class=bread');
    await table().findByRole('link', { name: 'Amul Toned Milk' });
    const lists = () => sent.filter(({ path }) => path === '/catalog/products');
    expect(lists()[0]!.search.get('tax_class_id')).toBe('bread');
    await userEvent.click(screen.getByRole('button', { name: 'Show products of all tax classes' }));
    await waitFor(() => expect(lists().at(-1)!.search.has('tax_class_id')).toBe(false));
  });

  it('a barcode search says which pack size has it', async () => {
    fakeBackend({
      ...masters,
      [LIST]: { body: paged([listItem({ matched_pack_size: '1 l' })]) }
    });
    show(allProductAbilities, '?q=8901262010023');
    expect(await table().findByText('Found by the code of 1 l')).toBeInTheDocument();
  });

  it('hides after a question; only a draft can be deleted', async () => {
    const sent = fakeBackend({
      ...masters,
      [LIST]: { body: paged(sampleProducts) },
      'POST /catalog/products/p-milk/hide': { body: { data: product({ status: 'hidden' }) } }
    });
    show();
    await table().findByRole('link', { name: 'Amul Toned Milk' });
    await userEvent.click(table().getByRole('button', { name: 'Actions for Amul Toned Milk' }));
    expect(await screen.findByRole('menuitem', { name: /Delete/ })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Hide' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('all 2 pack sizes in every city');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Hide product' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.some(({ path }) => path.endsWith('/hide'))).toBe(true);
  });

  it('when a draft went on sale meanwhile, deleting offers to hide it', async () => {
    fakeBackend({
      ...masters,
      [LIST]: { body: paged(sampleProducts) },
      'DELETE /catalog/products/p-dolo': {
        status: 409,
        body: {
          status: 409,
          code: 'PRODUCT_WAS_ACTIVE',
          detail: 'It was on sale. Hide it instead.'
        }
      },
      'GET /catalog/products/p-dolo': {
        body: { data: product({ id: 'p-dolo', name: 'Paracetamol 500 mg tablets' }) }
      }
    });
    show();
    await table().findByRole('link', { name: 'Amul Toned Milk' });
    await userEvent.click(table().getByRole('button', { name: /Actions for Paracetamol/ }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete product' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Hide product' }));
    expect(await screen.findByText('Hide Paracetamol 500 mg tablets?')).toBeInTheDocument();
  });

  it('empty, error and view only', async () => {
    fakeBackend({ ...masters, [LIST]: { body: paged([]) } });
    const { unmount } = show();
    expect(await screen.findByText('No products yet')).toBeInTheDocument();
    unmount();
    fakeBackend({ ...masters, [LIST]: { status: 500, body: { status: 500 } } });
    const second = show();
    expect(await screen.findByText(/Couldn't load products/)).toBeInTheDocument();
    second.unmount();
    const sent = fakeBackend({ [LIST]: { body: paged(sampleProducts) } });
    show(productViewOnly);
    await table().findByRole('link', { name: 'Amul Toned Milk' });
    expect(screen.queryByRole('link', { name: /Add product/ })).not.toBeInTheDocument();
    // Without the right to see the masters nothing asks for them.
    expect(sent.every(({ path }) => path === '/catalog/products')).toBe(true);
  });
});
