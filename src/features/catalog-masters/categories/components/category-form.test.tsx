import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { category, categoryList, image, sampleCategories } from '../../test-utils';
import { CategoryCreate } from './category-create';
import { CategoryEdit } from './category-edit';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const LIST = { 'GET /catalog/categories': { body: categoryList() } };
const problem = (status: number, code: string, extra: object = {}) => ({
  status,
  body: { status, code, detail: 'No.', ...extra }
});
const invalid = (errors: { field: string; message: string }[]) =>
  problem(400, 'VALIDATION_FAILED', { errors });

describe('CategoryForm (CAT-W1.1)', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    router.push.mockClear();
  });

  it('adds a sub-category: address follows the name, the branch is open afterwards', async () => {
    const sent = fakeBackend({
      ...LIST,
      'POST /catalog/categories': {
        status: 201,
        body: { data: category({ id: 'ghee', parent_id: 'milk', name: 'Ghee & butter' }) }
      }
    });
    renderWithQuery(<CategoryCreate parentId='milk' canEdit />);
    await userEvent.type(await screen.findByLabelText(/^Name/), 'Ghee & butter');
    expect(screen.getByLabelText(/^Web address/)).toHaveValue('ghee-butter');
    expect(
      screen.getByText('KiranaMart › Dairy, bread and eggs › Milk › Ghee & butter')
    ).toBeInTheDocument();
    // The product group comes from Dairy.
    expect(screen.queryByText('Product group')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create category' }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/dashboard/catalog/categories'));
    expect(sent.find(({ method }) => method === 'POST')!.body).toEqual({
      name: 'Ghee & butter',
      parent_id: 'milk',
      slug: 'ghee-butter',
      status: 'active',
      image_id: null
    });
    expect(window.localStorage.getItem('qc-admin.catalog.open-categories')).toBe(
      '["dairy","milk"]'
    );
  });

  it('checks a main category, sends nothing, and keeps an address someone typed', async () => {
    const sent = fakeBackend(LIST);
    renderWithQuery(<CategoryCreate canEdit />);
    const name = await screen.findByLabelText(/^Name/);
    await userEvent.type(name, 'S');
    await userEvent.click(screen.getByRole('button', { name: 'Create category' }));
    expect(await screen.findByText('Enter 2 to 60 letters')).toBeInTheDocument();
    expect(screen.getByText('Pick a product group')).toBeInTheDocument();
    await waitFor(() => expect(name).toHaveFocus());
    const slug = screen.getByLabelText(/^Web address/);
    await userEvent.clear(slug);
    await userEvent.type(slug, 'my-snacks');
    await userEvent.type(name, 'nacks');
    expect(slug).toHaveValue('my-snacks');
    expect(sent.some(({ method }) => method === 'POST')).toBe(false);
  });

  it('a taken name shows on the field, with a link to the other category', async () => {
    fakeBackend({
      ...LIST,
      'POST /catalog/categories': invalid([
        { field: 'name', message: 'Milk already has a sub-category called Toned milk.' }
      ])
    });
    renderWithQuery(<CategoryCreate parentId='milk' canEdit />);
    await userEvent.type(await screen.findByLabelText(/^Name/), 'toned milk');
    await userEvent.click(screen.getByRole('button', { name: 'Create category' }));
    expect(
      await screen.findByText('Milk already has a sub-category called Toned milk.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Toned milk' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/categories/toned/edit'
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it('what the backend refused stays on the field until the value changes', async () => {
    const message = 'Milk already has a sub-category called Toned milk.';
    fakeBackend({
      ...LIST,
      'POST /catalog/categories': invalid([{ field: 'name', message }])
    });
    renderWithQuery(<CategoryCreate parentId='milk' canEdit />);
    const name = await screen.findByLabelText(/^Name/);
    await userEvent.type(name, 'toned milk');
    await userEvent.click(screen.getByRole('button', { name: 'Create category' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    await userEvent.click(name);
    await userEvent.tab();
    expect(screen.getByText(message)).toBeInTheDocument();
    // The same value can be sent again.
    await userEvent.click(screen.getByRole('button', { name: 'Create category' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    await userEvent.type(name, ' 2');
    expect(screen.queryByText(message)).not.toBeInTheDocument();
  });

  it('edit: address locked, save off until something changes, hiding asks first', async () => {
    const sent = fakeBackend({
      ...LIST,
      'GET /catalog/categories/milk': { body: { data: category({ image: image() }) } },
      'PATCH /catalog/categories/milk': { body: { data: category({ status: 'hidden' }) } }
    });
    renderWithQuery(<CategoryEdit id='milk' canViewHistory />);
    expect(await screen.findByLabelText(/^Web address/)).toBeDisabled();
    const save = screen.getByRole('button', { name: 'Save changes' });
    expect(save).toBeDisabled();
    expect(screen.getByText('2 sub-categories')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Hidden' }));
    await userEvent.click(save);
    expect(sent.some(({ method }) => method === 'PATCH')).toBe(false);
    await userEvent.click(await screen.findByRole('button', { name: 'Hide category' }));
    await waitFor(() => expect(router.push).toHaveBeenCalled());
    expect(sent.find(({ method }) => method === 'PATCH')!.body).toEqual({
      name: 'Milk',
      parent_id: 'dairy',
      status: 'hidden',
      image_id: 'img1',
      version: 3
    });
  });

  it('someone else saved first: the form is locked until Reload', async () => {
    let name = 'Milk';
    fakeBackend({
      ...LIST,
      'GET /catalog/categories/milk': () => ({ body: { data: category({ name }) } }),
      'PATCH /catalog/categories/milk': problem(409, 'CATEGORY_VERSION_CONFLICT', {
        changed_by: 'Sana Qureshi'
      })
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderWithQuery(<CategoryEdit id='milk' canViewHistory={false} />);
    await userEvent.type(await screen.findByLabelText(/^Name/), ' drinks');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(
      await screen.findByText('Sana Qureshi updated this category in the meantime.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/)).toBeDisabled();
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Milk drinks');
    name = 'Fresh milk';
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    await waitFor(() => expect(screen.getByLabelText(/^Name/)).toHaveValue('Fresh milk'));
    expect(screen.getByLabelText(/^Name/)).toBeEnabled();
  });

  it('a place the backend refuses shows on the parent; saving again works', async () => {
    let answer: { status?: number; body?: unknown } = problem(409, 'CATEGORY_HAS_PRODUCTS', {
      detail: 'Curd holds products.'
    });
    fakeBackend({ ...LIST, 'POST /catalog/categories': () => answer });
    renderWithQuery(<CategoryCreate parentId='dairy' canEdit />);
    await userEvent.type(await screen.findByLabelText(/^Name/), 'Paneer');
    await userEvent.click(screen.getByRole('button', { name: 'Create category' }));
    expect(await screen.findByText('Curd holds products.')).toBeInTheDocument();
    answer = { status: 201, body: { data: sampleCategories[2] } };
    await userEvent.click(screen.getByRole('button', { name: 'Create category' }));
    await waitFor(() => expect(router.push).toHaveBeenCalled());
  });

  it('an unknown category says so', async () => {
    fakeBackend({ ...LIST, 'GET /catalog/categories/gone': problem(404, 'NOT_FOUND') });
    renderWithQuery(<CategoryEdit id='gone' canViewHistory={false} />);
    expect(await screen.findByText('Category not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to categories' })).toBeInTheDocument();
  });

  it('unsaved changes: Cancel asks first', async () => {
    fakeBackend(LIST);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderWithQuery(<CategoryCreate canEdit />);
    await userEvent.type(await screen.findByLabelText(/^Name/), 'Snacks');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(confirm).toHaveBeenCalledWith('Discard changes?');
    expect(router.push).not.toHaveBeenCalled();
  });
});
