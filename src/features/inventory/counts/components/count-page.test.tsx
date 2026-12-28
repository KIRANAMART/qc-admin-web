import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { paged } from '@/features/catalog-masters/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { countLines, mayAllStock, reviewCount, reviewLines, stockCount } from '../../test-utils';
import type { InventoryAbilities, StockCount } from '../../types';
import { unsentKey } from '../lib/unsent';
import { CountPage } from './count-page';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const C1 = '/inventory/counts/c1';
type Routes = Parameters<typeof fakeBackend>[0];

function open(
  count: StockCount,
  { abilities = {}, routes = {} }: { abilities?: Partial<InventoryAbilities>; routes?: Routes } = {}
) {
  const state = { count, lines: count.status === 'counting' ? countLines() : reviewLines() };
  const put =
    (id: string): Routes[string] =>
    ({ body }) => {
      const { counted } = body as { counted: number | null };
      state.lines = state.lines.map((line) => (line.id === id ? { ...line, counted } : line));
      state.count = {
        ...state.count,
        counted: state.lines.filter((line) => line.counted !== null).length
      };
      return { body: { data: state.lines.find((line) => line.id === id) } };
    };
  const sent = fakeBackend({
    'GET /inventory/counts/SC-000015': () => ({ body: { data: state.count } }),
    [`GET ${C1}/lines`]: ({ search: query }) => {
      const wanted = (query.get('search') ?? '').toLowerCase();
      return {
        body: paged(
          state.lines.filter(
            ({ counted, difference, pack_size: size }) =>
              (query.get('show') !== 'left' || counted === null) &&
              (query.get('show') !== 'differences' || difference !== 0) &&
              (query.get('show') !== 'as_expected' || difference === 0) &&
              (size!.product.name.toLowerCase().includes(wanted) || size!.barcode === wanted)
          )
        )
      };
    },
    ...Object.fromEntries(['l1', 'l2', 'l3', 'l4'].map((id) => [`PUT ${C1}/lines/${id}`, put(id)])),
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter hasMemory>
      <CountPage number='SC-000015' userId='me' abilities={{ ...mayAllStock, ...abilities }} />
      <Toaster />
    </NuqsTestingAdapter>
  );
  return { sent, state };
}
const field = (name: string) =>
  screen.findByRole('textbox', { name: new RegExp(`Counted, .*${name}`) });
const writes = (sent: ReturnType<typeof fakeBackend>) =>
  sent.filter(({ method }) => method !== 'GET');

beforeEach(() => {
  push.mockClear();
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});

describe('counting (INV-W1.3)', () => {
  it('saves each number when its field is left, and never shows how many there should be', async () => {
    const { sent } = open(stockCount());
    const peanuts = await field('Peanuts');
    expect(screen.getByText('2 of 4')).toBeVisible();
    expect(screen.queryByText(/expected/i)).toBeNull();
    await userEvent.type(peanuts, '24');
    expect(writes(sent)).toEqual([]);
    await userEvent.tab();
    expect(await screen.findByText('3 of 4')).toBeVisible();
    expect(writes(sent)).toMatchObject([{ path: `${C1}/lines/l3`, body: { counted: 24 } }]);
    expect(screen.getByText('Saved')).toBeVisible();
    // Leaving it once more sends nothing.
    await userEvent.click(peanuts);
    await userEvent.tab();
    expect(writes(sent)).toHaveLength(1);
  });

  it('scan, number, Enter, next scan', async () => {
    open(stockCount());
    await field('Peanuts');
    const search = screen.getByRole('searchbox');
    await userEvent.type(search, '8901000000203{Enter}');
    await waitFor(async () => expect(await field('Marie Gold')).toHaveFocus());
    await userEvent.keyboard('43{Enter}');
    expect(search).toHaveFocus();
    expect(await screen.findByText('3 of 4')).toBeVisible();
  });

  it('adds a scanned product that is not in the count', async () => {
    const { sent } = open(stockCount(), {
      routes: { [`POST ${C1}/lines`]: { status: 201, body: { data: countLines()[0] } } }
    });
    await field('Peanuts');
    await userEvent.type(screen.getByRole('searchbox'), '8901000000316{Enter}');
    expect(await screen.findByText('Not part of this count')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Add it to this count' }));
    await waitFor(() =>
      expect(writes(sent)).toMatchObject([{ body: { barcode: '8901000000316' } }])
    );
  });

  it('marks a wrong number and does not finish with it', async () => {
    const { sent } = open(stockCount());
    const peanuts = await field('Peanuts');
    await userEvent.type(peanuts, '12.5');
    await userEvent.tab();
    expect(await screen.findByText('Enter a whole number from 0 to 9,999')).toBeVisible();
    expect(screen.getByText('1 not saved')).toBeVisible();
    expect(peanuts).toHaveValue('12.5');
    expect(screen.getByRole('button', { name: 'Finish counting' })).toBeDisabled();
    expect(writes(sent)).toEqual([]);
  });

  it('keeps numbers without a connection, and sends them with their time later', async () => {
    let online = false;
    const { sent } = open(stockCount(), {
      routes: {
        [`PUT ${C1}/lines/l3`]: () =>
          online ? { body: { data: { ...countLines()[2], counted: 24 } } } : { status: 502 }
      }
    });
    await userEvent.type(await field('Peanuts'), '24');
    await userEvent.tab();
    expect(await screen.findByText('1 not sent yet')).toBeVisible();
    expect(screen.getByText('No connection.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Finish counting' })).toBeDisabled();
    expect(localStorage.getItem(unsentKey('c1', 'me'))).toContain('"counted":24');
    online = true;
    act(() => void window.dispatchEvent(new Event('online')));
    expect(await screen.findByText('Saved')).toBeVisible();
    expect(writes(sent).at(-1)!.body).toMatchObject({
      counted: 24,
      counted_at: expect.stringMatching(/Z$/)
    });
    expect(localStorage).toHaveLength(0);
  });

  it('sends what was kept before the page was loaded again', async () => {
    localStorage.setItem(
      unsentKey('c1', 'me'),
      JSON.stringify({ l4: { counted: 43, typedAt: '2026-12-28T04:00:00.000Z' } })
    );
    const { sent } = open(stockCount());
    expect(await screen.findByText('3 of 4')).toBeVisible();
    expect(writes(sent)).toMatchObject([
      { path: `${C1}/lines/l4`, body: { counted: 43, counted_at: '2026-12-28T04:00:00.000Z' } }
    ]);
  });

  it('asks before it finishes with products that nobody counted', async () => {
    const { sent } = open(stockCount(), {
      routes: { [`POST ${C1}/finish`]: { body: { data: reviewCount() } } }
    });
    await field('Peanuts');
    await userEvent.click(screen.getByRole('button', { name: 'Finish counting' }));
    const question = within(
      await screen.findByRole('dialog', { name: '2 products are not counted yet' })
    );
    await userEvent.click(question.getByRole('button', { name: 'Finish with 2' }));
    expect(await screen.findByText('SC-000015 is waiting for a review')).toBeVisible();
    expect(writes(sent)).toMatchObject([{ body: { leave_uncounted: true } }]);
    expect(push).toHaveBeenCalledWith('/dashboard/inventory/audits?store=BLR-01');
  });

  it('cancels after a question', async () => {
    open(stockCount(), {
      routes: { [`POST ${C1}/cancel`]: { body: { data: stockCount({ status: 'cancelled' }) } } }
    });
    await field('Peanuts');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel count' }));
    const question = within(await screen.findByRole('dialog', { name: 'Cancel this count?' }));
    await userEvent.click(question.getByRole('button', { name: 'Cancel count' }));
    expect(await screen.findByText('SC-000015 is cancelled')).toBeVisible();
  });

  it('only shows it to those who may not count', async () => {
    open(stockCount(), { abilities: { canCount: false } });
    expect(await field('Peanuts')).toHaveAttribute('readonly');
    expect(screen.queryByRole('button', { name: 'Finish counting' })).toBeNull();
  });
});

describe('review of a count (INV-W1.3)', () => {
  const table = async () => within(await screen.findByRole('table', { name: 'Counted products' }));

  it('approves the differences and counts one again', async () => {
    const { sent } = open(reviewCount(), {
      routes: {
        [`POST ${C1}/approve`]: {
          body: {
            data: reviewCount({
              status: 'finished',
              counted_again_in: { id: 'c9', number: 'SC-000017' }
            })
          }
        }
      }
    });
    const rows = await table();
    const cookies = within(await rows.findByRole('row', { name: /Cream Cookies/ }));
    expect(cookies.getByText('35')).toBeVisible();
    expect(cookies.getByText('−30')).toBeVisible();
    expect(cookies.getByText('Large difference')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Approve 3' })).toBeEnabled();
    await userEvent.click(cookies.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Approve 2' }));
    const question = within(await screen.findByRole('dialog', { name: 'Approve 2 differences?' }));
    expect(question.getByText('Short: 3 pieces, −₹84.00')).toBeVisible();
    expect(question.getByText(/Cream Cookies, 120 g is counted again/)).toBeVisible();
    await userEvent.click(question.getByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('2 products changed. SC-000017 started for 1')).toBeVisible();
    expect(writes(sent)).toMatchObject([{ body: { recount_line_ids: ['l1'] } }]);
  });

  it('counts again what open orders need, also when that is known only on approving', async () => {
    const { sent } = open(reviewCount(), {
      routes: {
        [`POST ${C1}/approve`]: {
          status: 409,
          body: {
            code: 'COUNT_LINES_BLOCKED',
            detail: 'Orders need more.',
            lines: [{ line_id: 'l2', product: 'Rusk, 300 g', counted: 15, reserved: 16 }]
          }
        }
      }
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Approve 3' }));
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Approve' })
    );
    expect(
      await screen.findByText('Rusk, 300 g: 15 on the shelf, 16 in open orders.')
    ).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Approve 2' }));
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Approve' })
    );
    await waitFor(() => expect(writes(sent).at(-1)!.body).toEqual({ recount_line_ids: ['l2'] }));
  });

  it('rejects the whole count with a reason', async () => {
    const { sent } = open(reviewCount(), {
      routes: { [`POST ${C1}/reject`]: { body: { data: reviewCount({ status: 'rejected' }) } } }
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Reject count…' }));
    const form = within(await screen.findByRole('dialog', { name: 'Reject the whole count?' }));
    await userEvent.type(form.getByRole('textbox'), 'The second shelf is missing');
    await userEvent.click(form.getByRole('button', { name: 'Reject count' }));
    expect(await screen.findByText('SC-000015 is rejected')).toBeVisible();
    expect(writes(sent)).toMatchObject([{ body: { reason: 'The second shelf is missing' } }]);
  });

  it('is not decided by those who counted, or may not approve', async () => {
    open(reviewCount({ counted_by_you: true }));
    expect(await screen.findByText('You counted here.')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Decision' })).toBeNull();
    expect((await table()).queryByRole('checkbox')).toBeNull();
  });

  it('says so when somebody else decided', async () => {
    open(reviewCount(), {
      routes: {
        [`POST ${C1}/approve`]: {
          status: 409,
          body: { code: 'COUNT_ALREADY_DECIDED', detail: 'Ravi Kumar approved this count.' }
        }
      }
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Approve 3' }));
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Approve' })
    );
    expect(await screen.findByText('Ravi Kumar approved this count.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Load the result' })).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Decision' })).toBeNull();
  });

  it('shows the result, and an unknown count', async () => {
    open(
      reviewCount({
        status: 'finished',
        decided_by_name: 'Ravi Kumar',
        decided_at: '2026-12-28T05:22:00+00:00'
      })
    );
    expect(await screen.findByText(/^Approved by Ravi Kumar/)).toBeVisible();
    expect(await (await table()).findAllByText('Stock changed')).toHaveLength(3);
  });

  it('shows an unknown count', async () => {
    open(reviewCount(), { routes: { 'GET /inventory/counts/SC-000015': { status: 404 } } });
    expect(await screen.findByText('Count not found')).toBeVisible();
  });
});
