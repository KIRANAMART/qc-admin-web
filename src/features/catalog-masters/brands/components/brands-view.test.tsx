import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import type { CatalogAbilities } from '../../shared/types';
import { allAbilities, brand, paged, sampleBrands, viewOnly } from '../../test-utils';
import { BrandsView } from './brands-view';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const LIST = 'GET /catalog/brands';
const show = (abilities: CatalogAbilities = allAbilities, searchParams = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <BrandsView abilities={abilities} />
    </NuqsTestingAdapter>
  );
const table = () => within(screen.getByRole('table', { name: 'Brands' }));

describe('BrandsView (CAT-W1.2)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    router.push.mockClear();
  });

  it('shows skeleton rows, then the brands with links', async () => {
    fakeBackend({ [LIST]: { body: paged(sampleBrands) } });
    show();
    expect(screen.getAllByTestId('row-skeleton').length).toBeGreaterThan(0);
    expect(await table().findByRole('link', { name: 'Amul' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/brands/amul/edit'
    );
    expect(table().getByText('Discount up to 10%')).toBeInTheDocument();
    expect(table().getByRole('link', { name: 'Britannia: 41 products' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/products?brand=britannia'
    );
    expect(screen.getByText('6 brands')).toBeInTheDocument();
  });

  it('sends filters and sort to the backend, and clears them', async () => {
    const sent = fakeBackend({
      [LIST]: ({ search }) => ({ body: paged(search.get('status') ? [] : sampleBrands) })
    });
    show();
    await table().findByRole('link', { name: 'Amul' });
    await userEvent.click(screen.getByRole('button', { name: 'Products' }));
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'hidden');
    await userEvent.selectOptions(screen.getByLabelText('Registered'), 'no');
    expect(await screen.findByText('No brands match')).toBeInTheDocument();
    expect(Object.fromEntries(sent.at(-1)!.search)).toEqual({
      status: 'hidden',
      registered: 'no',
      sort: 'products',
      direction: 'asc',
      page: '1',
      per_page: '20'
    });
    const [clear] = screen.getAllByRole('button', { name: 'Clear filters' });
    await userEvent.click(clear!);
    expect(await table().findByRole('link', { name: 'Amul' })).toBeInTheDocument();
  });

  it('hides after a question; Delete is off while products use the brand', async () => {
    const sent = fakeBackend({
      [LIST]: { body: paged(sampleBrands) },
      'PATCH /catalog/brands/britannia': { body: { data: brand({ status: 'hidden' }) } },
      'DELETE /catalog/brands/sunrise': { status: 204 }
    });
    show();
    await table().findByRole('link', { name: 'Amul' });
    await userEvent.click(table().getByRole('button', { name: 'Actions for Britannia' }));
    expect(await screen.findByRole('menuitem', { name: /Delete/ })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(screen.getByText('41 products use it')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Hide' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Its 41 products disappear from the shop');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Hide brand' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.find(({ method }) => method === 'PATCH')!.body).toMatchObject({
      status: 'hidden',
      version: 2,
      price_rule: 'up_to_mrp'
    });

    await userEvent.click(table().getByRole('button', { name: 'Actions for Sunrise Spices' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete brand' }));
    await waitFor(() => expect(sent.some(({ method }) => method === 'DELETE')).toBe(true));
  });

  it('empty, error and view only', async () => {
    let answer: { status?: number; body?: unknown } = { body: paged([]) };
    fakeBackend({ [LIST]: () => answer });
    const first = show();
    expect(await screen.findByText('No brands yet')).toBeInTheDocument();
    first.unmount();
    answer = { status: 503, body: { status: 503, code: 'DOWN' } };
    const second = show();
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    second.unmount();
    answer = { body: paged(sampleBrands) };
    show(viewOnly);
    expect(await table().findByText('Amul')).toBeInTheDocument();
    expect(table().queryByRole('link', { name: 'Amul' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '+ Add brand' })).not.toBeInTheDocument();
    await userEvent.click(table().getByRole('button', { name: 'Actions for Amul' }));
    expect((await screen.findAllByRole('menuitem')).map(({ textContent }) => textContent)).toEqual([
      'View 64 products',
      'View change history'
    ]);
  });
});
