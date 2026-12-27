import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import type { CatalogAbilities } from '../../shared/types';
import {
  allAbilities,
  attribute,
  categoryList,
  sampleAttributes,
  viewOnly
} from '../../test-utils';
import { AttributesView } from './attributes-view';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const base = {
  'GET /catalog/attributes': { body: { data: sampleAttributes } },
  'GET /catalog/categories': { body: categoryList() },
  'GET /catalog/attributes/a-flavour': { body: { data: attribute() } }
};
const show = (abilities: CatalogAbilities = allAbilities, searchParams = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <AttributesView abilities={abilities} />
    </NuqsTestingAdapter>
  );
const table = () => within(screen.getByRole('table', { name: 'Attributes' }));

describe('AttributesView (CAT-W1.3)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lists, searches and filters in the browser', async () => {
    const sent = fakeBackend(base);
    show();
    expect(await table().findByRole('button', { name: 'Storage' })).toBeInTheDocument();
    expect(screen.getByText('6 attributes: 4 built in, 2 your own')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'own');
    expect(await screen.findByText('2 attributes: 0 built in, 2 your own')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Search attributes'), 'storage');
    expect(await screen.findByText('No attributes match')).toBeInTheDocument();
    expect(sent).toHaveLength(1);
  });

  it('built in: only looks, without a form', async () => {
    fakeBackend(base);
    show(allAbilities, '?attribute=storage');
    const panel = within(await screen.findByRole('dialog', { name: 'Storage' }));
    expect(panel.getByText('Built in.')).toBeInTheDocument();
    expect(panel.getByText('Room temperature')).toBeInTheDocument();
    expect(panel.queryByRole('textbox')).not.toBeInTheDocument();
    expect(panel.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });

  it('adds a choice: checks first, Enter gives the next value', async () => {
    const sent = fakeBackend({
      ...base,
      'POST /catalog/attributes': { status: 201, body: { data: attribute({ name: 'Roast' }) } }
    });
    show();
    await userEvent.click(await screen.findByRole('button', { name: '+ Add attribute' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Add attribute' }));
    await userEvent.type(panel.getByLabelText(/^Name/), 'Roast');
    await userEvent.click(panel.getByRole('button', { name: 'Create attribute' }));
    expect(await panel.findByText('Pick at least one category')).toBeInTheDocument();
    expect(panel.getByText('Enter 2 to 100 values')).toBeInTheDocument();
    await userEvent.click(await panel.findByRole('checkbox', { name: 'Dairy, bread and eggs' }));
    expect(panel.queryByRole('checkbox', { name: 'Milk' })).not.toBeInTheDocument();
    await userEvent.type(panel.getByLabelText('Value 1'), 'Light{Enter}Medium{Enter}Dark');
    // The two first lines were there already; Enter puts a new one right below.
    expect(panel.getByLabelText('Value 3')).toHaveValue('Dark');
    await userEvent.click(panel.getByRole('button', { name: 'Create attribute' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.find(({ method }) => method === 'POST')!.body).toEqual({
      name: 'Roast',
      type: 'choice',
      belongs_to: 'product',
      used_in: 'main_categories',
      category_ids: ['dairy'],
      values: [{ label: 'Light' }, { label: 'Medium' }, { label: 'Dark' }],
      required: false,
      status: 'active'
    });
  });

  it('edit: used values stay, the order changes with arrow keys, "a must" asks first', async () => {
    const sent = fakeBackend({
      ...base,
      'PATCH /catalog/attributes/a-flavour': { body: { data: attribute() } }
    });
    show(allAbilities, '?attribute=flavour');
    const panel = within(await screen.findByRole('dialog', { name: 'Edit Flavour' }));
    expect(await panel.findByRole('button', { name: 'Remove Vanilla' })).toBeDisabled();
    expect(panel.getByRole('combobox', { name: /Answer/ })).toBeDisabled();
    await userEvent.click(panel.getByRole('button', { name: 'Remove Coffee' }));
    panel.getByRole('button', { name: 'Move Mango' }).focus();
    await userEvent.keyboard('{ArrowUp}');
    await userEvent.click(
      panel.getByRole('checkbox', { name: 'Must be filled for every product' })
    );
    await userEvent.click(panel.getByRole('button', { name: 'Save changes' }));
    const question = await screen.findByRole('dialog', { name: 'Make Flavour a must?' });
    expect(question).toHaveTextContent('23 products have no answer yet.');
    await userEvent.click(within(question).getByRole('button', { name: 'Save attribute' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.find(({ method }) => method === 'PATCH')!.body).toMatchObject({
      required: true,
      version: 4,
      values: [
        { id: 'v2', label: 'Mango' },
        { id: 'v1', label: 'Vanilla' },
        { id: 'v3', label: 'Chocolate' }
      ]
    });
  });

  it('a value that got used meanwhile: the reason is at the values', async () => {
    fakeBackend({
      ...base,
      'PATCH /catalog/attributes/a-flavour': {
        status: 409,
        body: { status: 409, code: 'ATTRIBUTE_VALUE_IN_USE', detail: '2 products use Coffee.' }
      }
    });
    show(allAbilities, '?attribute=flavour');
    await userEvent.click(await screen.findByRole('button', { name: 'Remove Coffee' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('2 products use Coffee.')).toBeInTheDocument();
  });

  it('a taken name links to that attribute', async () => {
    fakeBackend({
      ...base,
      'POST /catalog/attributes': {
        status: 400,
        body: {
          status: 400,
          code: 'VALIDATION_FAILED',
          errors: [{ field: 'name', message: 'There is already an attribute called Flavour.' }]
        }
      }
    });
    show(allAbilities, '?attribute=new');
    await userEvent.type(await screen.findByLabelText(/^Name/), 'flavour');
    await userEvent.click(screen.getByRole('radio', { name: 'All categories' }));
    await userEvent.type(screen.getByLabelText('Value 1'), 'A');
    await userEvent.type(screen.getByLabelText('Value 2'), 'B');
    await userEvent.click(screen.getByRole('button', { name: 'Create attribute' }));
    expect(await screen.findByRole('link', { name: 'Open Flavour' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/attributes?attribute=flavour'
    );
  });

  it('closing with changes asks; an old link says not found', async () => {
    fakeBackend(base);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { unmount } = show(allAbilities, '?attribute=new');
    await userEvent.type(await screen.findByLabelText(/^Name/), 'x');
    await userEvent.keyboard('{Escape}');
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    confirm.mockReturnValue(true);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    unmount();
    show(allAbilities, '?attribute=gone');
    expect(await screen.findByText('This attribute was not found.')).toBeInTheDocument();
  });

  it('view only: the panel is locked and ?attribute=new opens nothing', async () => {
    fakeBackend(base);
    const { unmount } = show(viewOnly, '?attribute=new');
    expect(await table().findByRole('button', { name: 'Flavour' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '+ Add attribute' })).not.toBeInTheDocument();
    unmount();
    show(viewOnly, '?attribute=flavour');
    const panel = within(await screen.findByRole('dialog', { name: 'Flavour' }));
    expect(await panel.findByLabelText(/^Name/)).toBeDisabled();
    expect(panel.queryByRole('button', { name: /Save|Remove|Move|Add value/ })).toBeNull();
  });
});
