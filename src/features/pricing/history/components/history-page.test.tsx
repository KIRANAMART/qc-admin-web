import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it } from 'vitest';
import { paged } from '@/features/catalog-masters/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { historyPage, mayAll, priceChange, sampleStores } from '../../test-utils';
import { HistoryPage } from './history-page';

type Route = Parameters<typeof fakeBackend>[0][string];

function open(history: Route, search = '') {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    'GET /pricing/history': history
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <HistoryPage abilities={mayAll} />
    </NuqsTestingAdapter>
  );
  return sent;
}
const asked = (sent: ReturnType<typeof fakeBackend>) =>
  sent.filter(({ path }) => path === '/pricing/history');

describe('HistoryPage (PRC-W1.4)', () => {
  it('lists the changes, and goes on to the next page', async () => {
    const sent = open({
      body: historyPage([priceChange({ note: 'Same as next door' })], { next_cursor: 'abc' })
    });
    const table = within(await screen.findByRole('table', { name: 'Price changes' }));
    expect(await table.findByText('▼ down ₹1.00')).toBeInTheDocument();
    expect(table.getByText('“Same as next door”')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(asked(sent).at(-1)!.search.get('cursor')).toBe('abc'));
  });

  it('opens every price of one product', async () => {
    const sent = open(({ search }) => ({
      body: historyPage(
        [priceChange()],
        search.has('pack_size_id') ? { lowest_30_days_paise: 3000 } : {}
      )
    }));
    const table = within(await screen.findByRole('table', { name: 'Price changes' }));
    await userEvent.click(await table.findByRole('button', { name: 'Marie Gold, 250 g' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Prices of this product' }));
    expect(await panel.findByText('₹30.00')).toBeInTheDocument();
    expect(panel.getByRole('link', { name: 'Set price' })).toHaveAttribute(
      'href',
      '/dashboard/pricing?store=BLR-01&set=p1'
    );
    const { search } = asked(sent).at(-1)!;
    expect(Object.fromEntries(search)).toMatchObject({ store_id: 's1', pack_size_id: 'p1' });
  });

  it('tells apart nothing changed and nothing found', async () => {
    open({ body: historyPage([]) });
    expect(await screen.findByText('No price changes in the last 7 days')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show last 30 days' }));
    expect(await screen.findByText('No price changes in the last 30 days')).toBeInTheDocument();
  });
  it('clears the filters', async () => {
    open({ body: historyPage([]) }, '?q=dragon');
    expect(await screen.findByText('No changes match')).toBeInTheDocument();
  });
  it('shows an error with the request id', async () => {
    open({ status: 500, body: {} });
    expect(await screen.findByText(/req_test/)).toBeInTheDocument();
  });

  it('does not ask for more than 90 days', async () => {
    const sent = open({ body: historyPage([]) }, '?range=custom&from=2026-01-01&to=2026-12-22');
    expect(await screen.findByText(/more than 90 days/)).toBeInTheDocument();
    expect(asked(sent)).toHaveLength(0);
  });

  it('shows the prices of vendors', async () => {
    const vendor = { id: 'v1', name: 'Sri Lakshmi Stores', number: 'VN-000012' };
    const sent = open(
      {
        body: historyPage([priceChange({ source: 'vendor', store: null, vendor, listing_id: 'x' })])
      },
      '?tab=vendors'
    );
    const table = within(await screen.findByRole('table', { name: 'Price changes' }));
    expect(await table.findByText('Sri Lakshmi Stores, VN-000012')).toBeInTheDocument();
    expect(asked(sent)[0]!.search.get('of')).toBe('vendors');
  });
});
