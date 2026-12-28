import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { categoryList, paged } from '@/features/catalog-masters/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  mayAll,
  mayLook,
  priceRule,
  rulePreview,
  sampleStores,
  vendorLimit
} from '../../test-utils';
import type { PriceRuleLine, PricingAbilities } from '../../types';
import { RulesPage } from './rules-page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const sampleRules = [
  priceRule(),
  priceRule({
    id: 'r2',
    applies_to: 'all',
    target_id: null,
    target_name: null,
    scope_type: 'all',
    scope_id: null,
    scope_name: null,
    method: 'off_mrp',
    percent: 5,
    active: false,
    prices: 0
  })
];
const sampleLimits = [
  vendorLimit(),
  vendorLimit({ id: 'l1', category_id: 'milk', category_name: 'Milk', max_discount_percent: 20 })
];

function open({
  search = '',
  abilities = mayAll,
  rules = sampleRules,
  routes = {}
}: {
  search?: string;
  abilities?: PricingAbilities;
  rules?: PriceRuleLine[];
  routes?: Parameters<typeof fakeBackend>[0];
} = {}) {
  const sent = fakeBackend({
    'GET /pricing/rules': { body: { data: rules } },
    'GET /pricing/vendor-limits': { body: { data: sampleLimits } },
    'GET /stores': { body: paged(sampleStores) },
    'GET /catalog/categories': { body: categoryList() },
    'POST /pricing/rules/preview': { body: { data: rulePreview() } },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <RulesPage abilities={abilities} />
    </NuqsTestingAdapter>
  );
  return sent;
}

const menu = async (rule: string, item: string) => {
  const table = within(await screen.findByRole('table', { name: 'Price rules' }));
  await userEvent.click(await table.findByRole('button', { name: `Actions for ${rule}` }));
  await userEvent.click(await screen.findByRole('menuitem', { name: item }));
};

describe('RulesPage (PRC-W1.3)', () => {
  beforeEach(() => {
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

  it('lists the rules and filters them', async () => {
    open();
    const table = within(await screen.findByRole('table', { name: 'Price rules' }));
    expect(await table.findByText('Buying cost + 12.5%')).toBeInTheDocument();
    expect(table.getByText('5% off MRP')).toBeInTheDocument();
    expect(table.getByRole('link', { name: '312 prices of Milk, Bengaluru' })).toHaveAttribute(
      'href',
      '/dashboard/pricing?rule=r1'
    );
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'off');
    await waitFor(() => expect(table.queryByText('Buying cost + 12.5%')).not.toBeInTheDocument());
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search rules' }), 'milk');
    expect(await screen.findByText('No rules match')).toBeInTheDocument();
  });

  it('starts with an empty page, and shows an error', async () => {
    open({ rules: [] });
    expect(await screen.findByText('No price rules yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add your first rule' })).toBeInTheDocument();
  });
  it('shows an error with the request id', async () => {
    open({ routes: { 'GET /pricing/rules': { status: 500, body: {} } } });
    expect(await screen.findByText(/req_test/)).toBeInTheDocument();
  });

  it('shows what changes before a new rule is saved', async () => {
    const sent = open({
      search: '?rule=new&category=milk',
      routes: { 'POST /pricing/rules': { status: 201, body: { data: priceRule() } } }
    });
    const form = within(await screen.findByRole('form', { name: 'Add price rule' }));
    await userEvent.click(form.getByRole('button', { name: 'See what changes' }));
    expect(await form.findByText(/Enter 0 to 500/)).toBeInTheDocument();
    await userEvent.type(form.getByRole('textbox', { name: /Markup/ }), '15');
    await userEvent.click(form.getByRole('button', { name: 'See what changes' }));
    const question = within(await screen.findByRole('dialog', { name: '312 prices change' }));
    expect(question.getByText(/200 go down, 100 go up/)).toBeInTheDocument();
    expect(question.getByText(/6 prices set by hand stay/)).toBeInTheDocument();
    expect(sent.some(({ path, method }) => method === 'POST' && path === '/pricing/rules')).toBe(
      false
    );
    await userEvent.click(question.getByRole('button', { name: 'Save rule' }));
    await waitFor(() =>
      expect(
        sent.find(({ path, method }) => method === 'POST' && path === '/pricing/rules')?.body
      ).toEqual({
        applies_to: 'category',
        target_id: 'milk',
        scope_type: 'all',
        scope_id: null,
        method: 'markup',
        percent: 15,
        rounding: 'nearest'
      })
    );
    await waitFor(() => expect(screen.queryByRole('form')).not.toBeInTheDocument());
  });

  it('shows real examples while the form is filled in', async () => {
    open({ search: '?rule=r1' });
    const examples = within(
      await screen.findByRole('region', { name: 'Example prices' }, { timeout: 3000 })
    );
    expect(examples.getByText('₹27.00')).toBeInTheDocument();
    expect(examples.getByText('Now ₹28.00')).toBeInTheDocument();
  });

  it('opens the rule that is already there', async () => {
    open({
      search: '?rule=new&category=milk',
      routes: {
        'POST /pricing/rules/preview': {
          status: 409,
          body: {
            status: 409,
            code: 'PRICE_RULE_EXISTS',
            detail: 'There is one.',
            rule_id: 'r1'
          }
        }
      }
    });
    await userEvent.type(await screen.findByRole('textbox', { name: /Markup/ }), '15');
    await userEvent.click(screen.getByRole('button', { name: 'See what changes' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Open the rule' }));
    expect(await screen.findByRole('form', { name: 'Milk, Bengaluru' })).toBeInTheDocument();
  });

  it('switches a rule off with the version that was loaded', async () => {
    const sent = open({
      routes: {
        'POST /pricing/rules/preview': {
          body: { data: rulePreview({ prices: 312, followed_by: ['All products, all stores'] }) }
        },
        'PATCH /pricing/rules/r1': { body: { data: priceRule({ active: false }) } }
      }
    });
    await menu('Milk, Bengaluru', 'Switch off');
    expect(await screen.findByText(/then follow All products, all stores/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Switch off' }));
    await waitFor(() =>
      expect(sent.find(({ method }) => method === 'PATCH')?.body).toMatchObject({
        active: false,
        version: 3,
        percent: 12.5
      })
    );
  });

  it('says where the prices go before a rule is deleted', async () => {
    const sent = open({
      routes: {
        'GET /pricing/rules/r1/removal': {
          body: { data: rulePreview({ prices: 312, without_rule: 312 }) }
        },
        'DELETE /pricing/rules/r1': { body: {} }
      }
    });
    await menu('Milk, Bengaluru', 'Delete');
    expect(await screen.findByText(/nothing goes off sale/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete rule' }));
    await waitFor(() => expect(sent.some(({ method }) => method === 'DELETE')).toBe(true));
  });

  it('shows how far a big change is, and locks that rule', async () => {
    open({ rules: [priceRule({ progress: { done: 300, total: 1200 } })], search: '?rule=r1' });
    expect(await screen.findByText(/300 of 1,200 pack sizes done/)).toBeInTheDocument();
    expect(await screen.findByText(/are being updated. It can be changed/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'See what changes' })).not.toBeInTheDocument();
  });

  it('lets others only look', async () => {
    open({ abilities: mayLook });
    const table = within(await screen.findByRole('table', { name: 'Price rules' }));
    await userEvent.click(
      await table.findByRole('button', { name: 'Actions for Milk, Bengaluru' })
    );
    expect(await screen.findByRole('menuitem', { name: 'Open' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '+ Add rule' })).not.toBeInTheDocument();
  });
});

describe('Limits for vendors (PRC-W1.3)', () => {
  it('shows the default and never deletes it', async () => {
    open({ search: '?tab=limits' });
    expect(await screen.findByText('At most 60% off')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit the limit for All categories' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Delete the limit for All categories' })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete the limit for Milk' })).toBeVisible();
  });

  it('changes a limit', async () => {
    const sent = open({
      search: '?tab=limits&limit=l1',
      routes: { 'PATCH /pricing/vendor-limits/l1': { body: { data: sampleLimits[1] } } }
    });
    const box = await screen.findByRole('textbox', { name: /Largest discount/ });
    await userEvent.clear(box);
    await userEvent.type(box, '91');
    await userEvent.click(screen.getByRole('button', { name: 'Save limit' }));
    expect(await screen.findByText(/Enter 1 to 90/)).toBeInTheDocument();
    await userEvent.clear(box);
    await userEvent.type(box, '25');
    expect(screen.getByText(/can go down to ₹75.00/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save limit' }));
    await waitFor(() =>
      expect(sent.find(({ method }) => method === 'PATCH')?.body).toEqual({
        max_discount_percent: 25,
        version: 1
      })
    );
  });
});
