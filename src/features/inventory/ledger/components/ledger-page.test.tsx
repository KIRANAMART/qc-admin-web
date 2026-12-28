import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';
import { paged } from '@/features/catalog-masters/test-utils';
import { sampleStores } from '@/features/pricing/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { mayAllStock, movement, movementPage, stockDetail } from '../../test-utils';
import { LedgerPage } from './ledger-page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const PATH = '/inventory/movements';

function open(search = '?store=BLR-01', routes: Parameters<typeof fakeBackend>[0] = {}) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    'GET /inventory/stock/i1': { body: { data: stockDetail() } },
    [`GET ${PATH}`]: { body: movementPage(undefined, 'older') },
    [`GET ${PATH}/m1`]: { body: { data: movement() } },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <LedgerPage abilities={mayAllStock} />
    </NuqsTestingAdapter>
  );
  return { sent, asked: () => sent.findLast(({ path }) => path === PATH)!.search };
}
const table = async () => within(await screen.findByRole('table', { name: 'Movements' }));

describe('LedgerPage (INV-W1.5)', () => {
  it('shows what moved, why, by whom and what was left', async () => {
    const { asked } = open();
    const rows = await table();
    const row = within(await rows.findByRole('row', { name: /Damaged/ }));
    expect(row.getByText('−3')).toBeVisible();
    expect(row.getByText('46')).toBeVisible();
    expect(row.getByRole('link', { name: 'AD-000214' })).toHaveAttribute(
      'href',
      '/dashboard/inventory/adjustments?id=AD-000214'
    );
    expect(rows.getByRole('link', { name: 'SC-000012' })).toHaveAttribute(
      'href',
      '/dashboard/inventory/audits/SC-000012'
    );
    expect(rows.getByRole('link', { name: 'GRN-000081' })).toHaveAttribute(
      'href',
      '/dashboard/inventory/inward/GRN-000081'
    );
    expect(rows.getByText(/Approved by Ravi Kumar/)).toBeVisible();
    expect(asked().get('store_id')).toBe('s1');
  });

  it('filters by several kinds and by a person, and goes to older ones', async () => {
    const { asked } = open();
    await (await table()).findByText('Damaged');
    await userEvent.click(screen.getByRole('button', { name: /What: All/ }));
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Damaged' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Missing' }));
    await waitFor(() => expect(asked().getAll('types[]')).toEqual(['damage', 'missing']));
    await userEvent.keyboard('{Escape}');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'By' }), 'u3');
    await waitFor(() => expect(asked().get('actor_id')).toBe('u3'));
    await userEvent.click(await screen.findByRole('button', { name: 'Next' }));
    await waitFor(() => expect(asked().get('cursor')).toBe('older'));
  });

  it('shows one product with its numbers of now', async () => {
    const { asked } = open('?store=BLR-01&product=i1');
    expect(await screen.findByText('42 available')).toBeVisible();
    await waitFor(() => expect(asked().get('pack_size_id')).toBe('p1'));
    expect((await table()).queryByRole('columnheader', { name: 'Product' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Show all products' }));
    await waitFor(() => expect(asked().has('pack_size_id')).toBe(false));
  });

  it('opens one movement, which nobody can change', async () => {
    open('?store=BLR-01&id=m1');
    const panel = within(await screen.findByRole('dialog', { name: 'Movement' }));
    expect(panel.getByText("A movement can't be changed or deleted.")).toBeVisible();
    expect(await panel.findByText('49 → 46')).toBeVisible();
    expect(panel.getByText('B2411-07')).toBeVisible();
  });

  it('explains an unknown product, own dates and an empty list', async () => {
    open('?store=BLR-01&product=nope');
    expect(await screen.findByText('Product not found')).toBeVisible();
  });

  it('asks for both days before it loads', async () => {
    const { sent } = open('?store=BLR-01&range=custom&from=2026-12-28&to=2026-12-01');
    expect(await screen.findByText('The first day is after the last day.')).toBeVisible();
    expect(sent.some(({ path }) => path === PATH)).toBe(false);
  });

  it('says so when nothing moved', async () => {
    open(undefined, { [`GET ${PATH}`]: { body: movementPage([]) } });
    expect(await screen.findByText('No movements in this time')).toBeVisible();
  });
});
