import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import type { CatalogAbilities } from '../../shared/types';
import { allAbilities, sampleTaxClasses, taxClass, taxClassList, viewOnly } from '../../test-utils';
import { TaxClassesView } from './tax-classes-view';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const base = {
  'GET /catalog/tax-classes': { body: taxClassList() },
  'GET /catalog/tax-classes/biscuits': { body: { data: taxClass() } }
};
const show = (abilities: CatalogAbilities = allAbilities, searchParams = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <TaxClassesView abilities={abilities} />
    </NuqsTestingAdapter>
  );
const table = () => within(screen.getByRole('table', { name: 'Tax classes' }));

describe('TaxClassesView (CAT-W1.4)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lists, and sends search and rate to the backend', async () => {
    const sent = fakeBackend(base);
    show(allAbilities, '?q=2202%2010');
    expect(await table().findByRole('button', { name: 'Aerated drinks' })).toBeInTheDocument();
    expect(table().getByText('2202 10')).toBeInTheDocument();
    expect(table().getByText('40%')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('GST rate'), 'GST rate: 0%');
    await waitFor(() => expect(sent.at(-1)!.search.get('gst_rate')).toBe('0'));
    expect(sent.at(-1)!.search.get('search')).toBe('220210');
  });

  it('adds a class; no rate is picked in advance', async () => {
    const sent = fakeBackend({
      ...base,
      'POST /catalog/tax-classes': { status: 201, body: { data: taxClass({ name: 'Ghee' }) } }
    });
    show();
    await userEvent.click(await screen.findByRole('button', { name: '+ Add tax class' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Add tax class' }));
    expect(panel.getAllByRole('radio').map((radio) => radio.getAttribute('aria-label'))).toEqual([
      '0%',
      '5%',
      '18%',
      '40%'
    ]);
    await userEvent.type(panel.getByLabelText(/^Name/), 'Ghee');
    await userEvent.type(panel.getByLabelText(/^HSN code/), '0405 90');
    await userEvent.click(panel.getByRole('button', { name: 'Create tax class' }));
    expect(await panel.findByText('Pick a rate')).toBeInTheDocument();
    await userEvent.click(panel.getByRole('radio', { name: '5%' }));
    await userEvent.click(panel.getByRole('button', { name: 'Create tax class' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.find(({ method }) => method === 'POST')!.body).toEqual({
      name: 'Ghee',
      hsn_code: '040590',
      gst_rate: 5,
      note: null
    });
  });

  it('the same code and rate: links to the class that has them', async () => {
    fakeBackend({
      ...base,
      'POST /catalog/tax-classes': {
        status: 400,
        body: {
          status: 400,
          code: 'VALIDATION_FAILED',
          errors: [{ field: 'hsn_code', message: '1905 with 5% is already there: Biscuits.' }]
        }
      }
    });
    show(allAbilities, '?class=new');
    const panel = within(await screen.findByRole('dialog', { name: 'Add tax class' }));
    await userEvent.type(panel.getByLabelText(/^Name/), 'Cookies');
    await userEvent.type(panel.getByLabelText(/^HSN code/), '1905');
    await userEvent.click(panel.getByRole('radio', { name: '5%' }));
    await userEvent.click(panel.getByRole('button', { name: 'Create tax class' }));
    expect(await panel.findByText('1905 with 5% is already there: Biscuits.')).toBeInTheDocument();
    expect(await panel.findByRole('link', { name: 'Open Biscuits' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/tax?class=biscuits'
    );
  });

  it('a new rate for a used class asks first and says what happens', async () => {
    const sent = fakeBackend({
      ...base,
      'PATCH /catalog/tax-classes/biscuits': { body: { data: taxClass({ gst_rate: 18 }) } }
    });
    show(allAbilities, '?class=biscuits');
    const panel = within(await screen.findByRole('dialog', { name: 'Edit Biscuits' }));
    await userEvent.click(await panel.findByRole('radio', { name: '18%' }));
    await userEvent.click(panel.getByRole('button', { name: 'Save changes' }));
    const question = await screen.findByRole('dialog', { name: 'Change GST from 5% to 18%?' });
    expect(question).toHaveTextContent('This changes 88 products for every new order');
    expect(question).toHaveTextContent('Our share gets smaller.');
    expect(question).toHaveTextContent('Check with your CA before you save.');
    expect(sent.some(({ method }) => method === 'PATCH')).toBe(false);
    await userEvent.click(within(question).getByRole('button', { name: 'Change to 18%' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.find(({ method }) => method === 'PATCH')!.body).toMatchObject({
      gst_rate: 18,
      version: 1
    });
  });

  it('empty, and view only with a locked panel', async () => {
    let list = taxClassList([]);
    fakeBackend({ ...base, 'GET /catalog/tax-classes': () => ({ body: list }) });
    const { unmount } = show();
    await userEvent.click(await screen.findByRole('button', { name: 'Add your first tax class' }));
    expect(await screen.findByRole('dialog', { name: 'Add tax class' })).toBeInTheDocument();
    unmount();
    list = taxClassList(sampleTaxClasses);
    show(viewOnly, '?class=biscuits');
    const panel = within(await screen.findByRole('dialog', { name: 'Biscuits' }));
    expect(await panel.findByLabelText(/^HSN code/)).toBeDisabled();
    expect(panel.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
    expect(panel.getAllByRole('button', { name: 'Close' }).length).toBeGreaterThan(0);
  });
});
