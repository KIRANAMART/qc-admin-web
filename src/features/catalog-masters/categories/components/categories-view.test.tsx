import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { Toaster } from '@kiranamart/ui-web';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import type { CatalogAbilities } from '../../shared/types';
import { allAbilities, categoryList, sampleCategories, viewOnly } from '../../test-utils';
import { reordered } from '../lib/tree';
import { CategoriesView } from './categories-view';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const LIST = 'GET /catalog/categories';
const REORDER = 'POST /catalog/categories/reorder';
const show = (abilities: CatalogAbilities = allAbilities, searchParams = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <CategoriesView abilities={abilities} />
      <Toaster />
    </NuqsTestingAdapter>
  );
const rows = (list: string) =>
  within(screen.getByRole('list', { name: list }))
    .getAllByRole('button', { name: /^Move / })
    .map((handle) => handle.getAttribute('aria-label')!.slice(5));

describe('CategoriesView (CAT-W1.1)', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    router.push.mockClear();
  });

  it('shows the main categories, opens a branch and remembers it', async () => {
    fakeBackend({ [LIST]: { body: categoryList() } });
    const { unmount } = show();
    expect(screen.getByRole('status', { name: 'Loading categories' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Cleaning' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/categories/cleaning/edit'
    );
    expect(screen.getByText('3 main categories, 8 in all')).toBeInTheDocument();
    expect(screen.queryByText('Milk')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open Dairy, bread and eggs' }));
    expect(screen.getByRole('link', { name: 'Milk' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Milk: 38 products' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/products?category=milk'
    );
    unmount();
    show();
    expect(await screen.findByRole('link', { name: 'Milk' })).toBeInTheDocument();
  });

  it('search opens the branches, marks the match and locks the order', async () => {
    fakeBackend({ [LIST]: { body: categoryList() } });
    show(allAbilities, '?q=flav');
    expect(await screen.findByText('Flav')).toHaveProperty('tagName', 'MARK');
    expect(screen.getByText('1 category found')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Move/ })).not.toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Search categories'));
    await userEvent.type(screen.getByLabelText('Search categories'), 'soap');
    expect(await screen.findByText('No categories match')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(await screen.findByRole('link', { name: 'Cleaning' })).toBeInTheDocument();
  });

  it('arrow keys save the new order with the version of the branch; Undo brings it back', async () => {
    let list = categoryList();
    let version = 1;
    const sent = fakeBackend({
      [LIST]: () => ({ body: list }),
      [REORDER]: ({ body }) => {
        const { category_ids: ids } = body as { category_ids: string[] };
        list = categoryList(reordered(list.data, ids), `main-v${++version}`);
        return { body: list };
      }
    });
    show();
    const handle = await screen.findByRole('button', { name: 'Move Cleaning' });
    handle.focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(rows('Categories')).toEqual([
      'Fruits and vegetables',
      'Cleaning',
      'Dairy, bread and eggs'
    ]);
    expect(await screen.findByText('Order saved')).toBeInTheDocument();
    expect(sent.find(({ method }) => method === 'POST')!.body).toEqual({
      parent_id: null,
      category_ids: ['veg', 'cleaning', 'dairy'],
      version: 'main-v1'
    });
    expect(screen.getByRole('button', { name: 'Move Cleaning' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('The old order is back')).toBeInTheDocument();
    expect(sent.filter(({ method }) => method === 'POST')[1]!.body).toMatchObject({
      category_ids: ['veg', 'dairy', 'cleaning'],
      version: 'main-v2'
    });
  });

  it('dragging moves only among the neighbours; Escape stops it', async () => {
    window.localStorage.setItem('qc-admin.catalog.open-categories', '["dairy"]');
    const sent = fakeBackend({
      [LIST]: { body: categoryList() },
      [REORDER]: ({ body }) => ({
        body: categoryList(
          reordered(sampleCategories, (body as { category_ids: string[] }).category_ids)
        )
      })
    });
    // jsdom knows no real pointer to capture.
    vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => undefined);
    show();
    const milk = await screen.findByRole('button', { name: 'Move Milk' });
    const inside = within(screen.getByRole('list', { name: 'Inside Dairy, bread and eggs' }));
    // jsdom has no layout: give the three rows 50 px each.
    const items = inside
      .getAllByRole('listitem')
      .filter((li) => li.parentElement === inside.getAllByRole('listitem')[0]!.parentElement);
    items.forEach((li, i) => {
      li.getBoundingClientRect = () => ({ top: i * 50, height: 50 }) as DOMRect;
    });
    fireEvent.pointerDown(milk, { button: 0, clientY: 10 });
    fireEvent.pointerMove(milk, { clientY: 5000 });
    expect(screen.getByTestId('drop-line')).toBeInTheDocument();
    fireEvent.keyDown(milk, { key: 'Escape' });
    expect(screen.queryByTestId('drop-line')).not.toBeInTheDocument();
    fireEvent.pointerUp(milk);
    expect(sent.some(({ method }) => method === 'POST')).toBe(false);

    fireEvent.pointerDown(milk, { button: 0, clientY: 10 });
    fireEvent.pointerMove(milk, { clientY: 5000 });
    fireEvent.pointerUp(milk);
    await waitFor(() =>
      expect(sent.find(({ method }) => method === 'POST')?.body).toMatchObject({
        parent_id: 'dairy',
        category_ids: ['curd', 'eggs', 'milk'],
        version: categoryList().data.find(({ id }) => id === 'dairy')!.children_version
      })
    );
  });

  it('someone else changed the branch: the saved order comes back with a warning', async () => {
    fakeBackend({
      [LIST]: { body: categoryList() },
      [REORDER]: { status: 409, body: { status: 409, code: 'CATEGORY_ORDER_CONFLICT' } }
    });
    show();
    (await screen.findByRole('button', { name: 'Move Cleaning' })).focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(await screen.findByRole('alert')).toHaveTextContent('The order was not saved.');
    expect(rows('Categories').at(-1)).toBe('Cleaning');
  });

  it('on a phone the order is changed with arrows and saved once with Done', async () => {
    const sent = fakeBackend({
      [LIST]: { body: categoryList() },
      [REORDER]: { body: categoryList() }
    });
    show();
    await userEvent.click(await screen.findByRole('button', { name: 'Change order' }));
    await userEvent.selectOptions(screen.getByLabelText('Inside'), 'dairy');
    const order = screen.getByRole('list', { name: 'Order' });
    expect(within(order).getByRole('button', { name: 'Move Milk up' })).toBeDisabled();
    await userEvent.click(within(order).getByRole('button', { name: 'Move Eggs up' }));
    await userEvent.click(within(order).getByRole('button', { name: 'Move Eggs up' }));
    expect(sent.some(({ method }) => method === 'POST')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByLabelText('Inside')).not.toBeInTheDocument());
    const posts = sent.filter(({ method }) => method === 'POST');
    expect(posts).toHaveLength(1);
    expect(posts[0]!.body).toMatchObject({ category_ids: ['eggs', 'milk', 'curd'] });
  });

  it('asks before hiding a category with products, not before showing one', async () => {
    const sent = fakeBackend({
      [LIST]: { body: categoryList() },
      'PATCH /catalog/categories/dairy': { body: { data: sampleCategories[1] } },
      'PATCH /catalog/categories/cleaning': { body: { data: sampleCategories[7] } }
    });
    show();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for Dairy, bread and eggs' })
    );
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Hide' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('the 5 sub-categories below it and 96 products');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Hide category' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Actions for Cleaning' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Show' }));
    await waitFor(() =>
      expect(sent.filter(({ method }) => method === 'PATCH').map(({ body }) => body)).toMatchObject(
        [
          { status: 'hidden', version: 3, product_group: 'dairy' },
          { status: 'active', food: false }
        ]
      )
    );
  });

  it('deletes only an empty category; else it says what is inside', async () => {
    const sent = fakeBackend({
      [LIST]: { body: categoryList() },
      'DELETE /catalog/categories/cleaning': {
        status: 409,
        body: { status: 409, code: 'CATEGORY_HAS_PRODUCTS', detail: '1 product is in it.' }
      }
    });
    show();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for Dairy, bread and eggs' })
    );
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    let dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('It has 5 sub-categories and 96 products.');
    expect(within(dialog).queryByRole('button', { name: 'Delete category' })).toBeNull();
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Close' })[0]!);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await userEvent.click(screen.getByRole('button', { name: 'Actions for Cleaning' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete category' }));
    expect(await screen.findByText('1 product is in it.')).toBeInTheDocument();
    expect(sent.filter(({ method }) => method === 'DELETE')).toHaveLength(1);
  });

  it('empty and error', async () => {
    let answer: { status?: number; body?: unknown } = { body: categoryList([]) };
    fakeBackend({ [LIST]: () => answer });
    const { unmount } = show();
    expect(await screen.findByText('No categories yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add your first category' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Search categories')).not.toBeInTheDocument();
    unmount();
    answer = { status: 500, body: { status: 500, code: 'SERVER_ERROR' } };
    show();
    const retry = await screen.findByRole('button', { name: 'Retry' });
    answer = { body: categoryList() };
    await userEvent.click(retry);
    expect(await screen.findByRole('link', { name: 'Cleaning' })).toBeInTheDocument();
  });

  it('view only: no add, no order, no link to edit', async () => {
    fakeBackend({ [LIST]: { body: categoryList() } });
    show(viewOnly);
    expect(await screen.findByText('Cleaning')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Cleaning' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '+ Add category' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Move|Change order/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Actions for Cleaning' }));
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual([
      'View change history'
    ]);
  });
});
