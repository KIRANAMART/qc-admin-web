import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { allAbilities, city, cityPage } from '../test-utils';
import type { CityAbilities } from '../types';
import { CitiesView } from './cities-view';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const bengaluru = city({
  id: 'blr',
  name: 'Bengaluru',
  state: 'Karnataka',
  code: 'BLR',
  status: 'live',
  stores: { open: 5, total: 6 },
  city_heads: [{ id: 's1', name: 'Ravi Kumar' }]
});

const renderView = (abilities: CityAbilities = allAbilities, searchParams = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <CitiesView abilities={abilities} />
    </NuqsTestingAdapter>
  );

describe('CitiesView (STR-W1.1)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows loading rows, then the cities with links and the footer', async () => {
    fakeBackend({ 'GET /stores/cities': { body: cityPage([bengaluru, city()]) } });
    renderView();
    expect(screen.getAllByTestId('city-skeleton').length).toBeGreaterThan(0);
    const table = await screen.findByRole('table', { name: 'Cities' });
    const link = await within(table).findByRole('link', { name: 'Bengaluru' });
    expect(link).toHaveAttribute('href', '/dashboard/stores/cities/blr/edit');
    expect(
      within(table).getByRole('link', { name: 'Bengaluru: 5 open of 6 dark stores' })
    ).toHaveAttribute('href', '/dashboard/stores?city=blr');
    expect(within(table).getByText('Ravi Kumar')).toBeInTheDocument();
    expect(within(table).getByText('Not assigned')).toBeInTheDocument();
    expect(screen.getByText('2 cities: 1 live, 1 coming soon')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+ Add city' })).toBeInTheDocument();
  });

  it('before the first city: no search, one button to add', async () => {
    fakeBackend({ 'GET /stores/cities': { body: cityPage([]) } });
    renderView();
    expect(await screen.findByText('No cities yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add your first city' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Search cities')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '+ Add city' })).not.toBeInTheDocument();
  });

  it('no match: Clear filters resets search and status', async () => {
    const sent = fakeBackend({
      'GET /stores/cities': (req) => ({
        body: cityPage(req.search.get('search') ? [] : [bengaluru])
      })
    });
    renderView(allAbilities, '?q=surat&status=live');
    expect(await screen.findByText('No cities match')).toBeInTheDocument();
    expect(sent[0]!.search.get('status')).toBe('live');
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!);
    expect((await screen.findAllByText('Bengaluru')).length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Search cities')).toHaveValue('');
    expect(sent.at(-1)!.search.has('status')).toBe(false);
  });

  it('shows the error with its request id and retries', async () => {
    let fail = true;
    fakeBackend({
      'GET /stores/cities': () => (fail ? { status: 500 } : { body: cityPage([bengaluru]) })
    });
    renderView();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load cities. Request id req_test."
    );
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect((await screen.findAllByText('Bengaluru')).length).toBeGreaterThan(0);
  });

  it('sorts by a column and flips the direction', async () => {
    const sent = fakeBackend({ 'GET /stores/cities': { body: cityPage([bengaluru]) } });
    renderView();
    await screen.findAllByText('Bengaluru');
    await userEvent.click(screen.getByRole('button', { name: 'Updated' }));
    await waitFor(() => expect(sent.at(-1)!.search.get('sort')).toBe('updated_at'));
    await userEvent.click(screen.getByRole('button', { name: 'Updated' }));
    await waitFor(() => expect(sent.at(-1)!.search.get('direction')).toBe('desc'));
    expect(screen.getByRole('columnheader', { name: 'Updated' })).toHaveAttribute(
      'aria-sort',
      'descending'
    );
  });

  it('a page past the end goes back to the first page', async () => {
    const sent = fakeBackend({
      'GET /stores/cities': (req) => ({
        body: cityPage(req.search.get('page') === '1' ? [bengaluru] : [], 1)
      })
    });
    renderView(allAbilities, '?page=9');
    expect((await screen.findAllByText('Bengaluru')).length).toBeGreaterThan(0);
    expect(sent.map((r) => r.search.get('page'))).toEqual(['9', '1']);
  });

  it('without rights: no add button, no edit links, and the menu has only View stores', async () => {
    fakeBackend({ 'GET /stores/cities': { body: cityPage([bengaluru]) } });
    renderView({ canCreate: false, canEdit: false, canViewHistory: false });
    await screen.findAllByText('Bengaluru');
    expect(screen.queryByRole('link', { name: '+ Add city' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Bengaluru' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Actions for Bengaluru' }));
    expect((await screen.findAllByRole('menuitem')).map((item) => item.textContent)).toEqual([
      'View stores'
    ]);
  });
});
