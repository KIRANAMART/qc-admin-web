import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { paged } from '@/features/catalog-masters/test-utils';
import { sampleStores } from '@/features/pricing/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  adjustment,
  adjustmentDetail,
  adjustmentPage,
  mayAllStock,
  waitingAdjustment
} from '../../test-utils';
import type { AdjustmentDetail, InventoryAbilities } from '../../types';
import { AdjustmentsPage } from './adjustments-page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const PATH = '/inventory/adjustments';

function open(
  search = '?store=BLR-01',
  {
    abilities = {},
    detail = {},
    routes = {}
  }: {
    abilities?: Partial<InventoryAbilities>;
    detail?: Partial<AdjustmentDetail>;
    routes?: Parameters<typeof fakeBackend>[0];
  } = {}
) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    [`GET ${PATH}`]: ({ search: query }) => ({
      body: adjustmentPage(query.get('status') === 'waiting' ? [waitingAdjustment] : undefined)
    }),
    [`GET ${PATH}/AD-000215`]: { body: { data: adjustmentDetail(waitingAdjustment, detail) } },
    [`GET ${PATH}/AD-000214`]: { body: { data: adjustmentDetail(adjustment()) } },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <AdjustmentsPage abilities={{ ...mayAllStock, ...abilities }} />
      <Toaster />
    </NuqsTestingAdapter>
  );
  return sent;
}
const panel = async () => within(await screen.findByRole('dialog', { name: 'Adjustment' }));

describe('AdjustmentsPage (INV-W1.2)', () => {
  it('lists the last 30 days, and those that wait whatever their age', async () => {
    const sent = open();
    const rows = within(await screen.findByRole('table', { name: 'Adjustments' }));
    expect(await rows.findByText('AD-000214')).toBeVisible();
    expect(rows.getByText('−3')).toBeVisible();
    expect(rows.getByText('₹84.00')).toBeVisible();
    const asked = () => sent.findLast(({ path }) => path === PATH)!.search;
    expect(asked().get('from')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await userEvent.click(screen.getByRole('tab', { name: 'Waiting 1' }));
    await waitFor(() => expect(asked().get('status')).toBe('waiting'));
    expect(asked().has('from')).toBe(false);
    await userEvent.click(await rows.findByRole('button', { name: 'Check AD-000215' }));
    expect(await (await panel()).findByText('AD-000215', { exact: false })).toBeVisible();
  });

  it('approves', async () => {
    const sent = open('?store=BLR-01&id=AD-000215', {
      routes: {
        [`POST ${PATH}/a2/approve`]: {
          body: { data: adjustmentDetail({ ...waitingAdjustment, status: 'saved' }) }
        }
      }
    });
    await userEvent.click(await (await panel()).findByRole('button', { name: 'Approve' }));
    expect(await screen.findByText(/^Approved. 9 on hand/)).toBeVisible();
    expect(sent.some(({ path }) => path === `${PATH}/a2/approve`)).toBe(true);
  });

  it('needs a reason to reject', async () => {
    const sent = open('?store=BLR-01&id=AD-000215', {
      routes: {
        [`POST ${PATH}/a2/reject`]: {
          body: { data: adjustmentDetail({ ...waitingAdjustment, status: 'rejected' }) }
        }
      }
    });
    const inside = await panel();
    await userEvent.click(await inside.findByRole('button', { name: 'Reject…' }));
    await userEvent.click(inside.getByRole('button', { name: 'Reject' }));
    expect(await inside.findByText('Write a reason, at least 5 letters')).toBeVisible();
    await userEvent.type(inside.getByRole('textbox'), 'Send them back');
    await userEvent.click(inside.getByRole('button', { name: 'Reject' }));
    expect(await screen.findByText('AD-000215 was rejected')).toBeVisible();
    expect(sent.find(({ path }) => path.endsWith('/reject'))!.body).toEqual({
      reason: 'Send them back'
    });
  });

  it('lets nobody but a super admin approve their own', async () => {
    open('?store=BLR-01&id=AD-000215', { detail: { is_yours: true } });
    const inside = await panel();
    expect(await inside.findByText('You made this adjustment.')).toBeVisible();
    expect(inside.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  it('says who was first when it is decided already', async () => {
    open('?store=BLR-01&id=AD-000215', {
      routes: {
        [`POST ${PATH}/a2/approve`]: {
          status: 409,
          body: { code: 'ADJUSTMENT_ALREADY_DECIDED', detail: 'Ravi Kumar approved it already.' }
        }
      }
    });
    const inside = await panel();
    await userEvent.click(await inside.findByRole('button', { name: 'Approve' }));
    expect(await inside.findByText('Ravi Kumar approved it already.')).toBeVisible();
    expect(inside.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  it('reverses a saved one', async () => {
    open('?store=BLR-01&id=AD-000214', {
      routes: {
        [`POST ${PATH}/a1/reverse`]: {
          body: { data: adjustmentDetail(adjustment({ status: 'reversed' })) }
        }
      }
    });
    await userEvent.click(await (await panel()).findByRole('button', { name: 'Reverse' }));
    expect(await screen.findByText('Reversed. 46 on hand')).toBeVisible();
  });
});
