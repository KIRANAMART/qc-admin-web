import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cityPage } from '@/features/cities/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { bengaluru, pune } from '@/features/stores/test-utils';
import { page, row } from '../test-utils';
import { ApplicationsView } from './applications-view';

const PATH = '/partners/applications';
const cities = { 'GET /stores/cities': { body: cityPage([bengaluru, pune]) } };
const renderView = (searchParams = '', canFilterCities = true) =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={searchParams} hasMemory>
      <ApplicationsView abilities={{ canFilterCities }} />
    </NuqsTestingAdapter>
  );
const lastQuery = (sent: ReturnType<typeof fakeBackend>) =>
  Object.fromEntries(sent.filter((req) => req.path === PATH).at(-1)?.search ?? []);

describe('ApplicationsView (VND-W1.1)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('opens on the work to review, oldest first, with counts', async () => {
    const sent = fakeBackend({
      ...cities,
      [`GET ${PATH}`]: {
        body: page([row(), row({ id: 'a2', shop_name: 'Fresh Basket', submit_count: 2 })])
      }
    });
    renderView();
    expect(screen.getAllByTestId('application-skeleton').length).toBeGreaterThan(0);
    const table = await screen.findByRole('table', { name: 'Vendor applications' });
    expect(await within(table).findByRole('link', { name: 'Gupta Fresh Mart' })).toHaveAttribute(
      'href',
      '/dashboard/partners/vendors/onboarding/a1'
    );
    expect(within(table).getByText('Resubmitted')).toBeInTheDocument();
    expect(within(table).getAllByText('1 of 5 OK')).toHaveLength(2);
    expect(within(table).getAllByText('4 days')[0]).toHaveClass('text-destructive');
    expect(screen.getByRole('tab', { name: /To review/ })).toHaveTextContent('2');
    expect(screen.getByRole('tab', { name: /Approved/ })).toHaveTextContent('12');
    expect(screen.getByText('2 applications, oldest first')).toBeInTheDocument();
    expect(lastQuery(sent)).toMatchObject({ status: 'submitted', direction: 'asc', page: '1' });
  });

  it('tabs, search and filters go to the backend; the tab stays when filters are cleared', async () => {
    const sent = fakeBackend({
      ...cities,
      [`GET ${PATH}`]: (req) => ({ body: page(req.search.get('search') ? [] : [row()]) })
    });
    renderView('?page=3');
    await screen.findAllByText('Gupta Fresh Mart');
    await userEvent.click(screen.getByRole('tab', { name: /Approved/ }));
    await waitFor(() =>
      expect(lastQuery(sent)).toMatchObject({ status: 'approved', direction: 'desc', page: '1' })
    );
    await userEvent.selectOptions(screen.getByLabelText('City'), 'pnq');
    await userEvent.selectOptions(screen.getByLabelText('Delivery by'), 'company_delivery');
    await userEvent.type(screen.getByLabelText('Search applications'), 'nobody');
    expect(await screen.findByText('No applications match')).toBeInTheDocument();
    expect(lastQuery(sent)).toMatchObject({
      status: 'approved',
      city_id: 'pnq',
      delivery_mode: 'company_delivery',
      search: 'nobody'
    });
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!);
    await screen.findAllByText('Gupta Fresh Mart');
    expect(lastQuery(sent)).toEqual({
      status: 'approved',
      direction: 'desc',
      page: '1',
      per_page: '20'
    });
  });

  it('sorting turns the order around', async () => {
    const sent = fakeBackend({ ...cities, [`GET ${PATH}`]: { body: page([row()]) } });
    renderView();
    await screen.findAllByText('Gupta Fresh Mart');
    await userEvent.click(screen.getByRole('button', { name: /Submitted/ }));
    await waitFor(() => expect(lastQuery(sent).direction).toBe('desc'));
  });

  it('empty tab, and no applications at all', async () => {
    fakeBackend({ ...cities, [`GET ${PATH}`]: { body: page([]) } });
    const { unmount } = renderView();
    expect(await screen.findByText('Nothing to review')).toBeInTheDocument();
    unmount();
    fakeBackend({ ...cities, [`GET ${PATH}`]: { body: page([], 0, 0) } });
    renderView();
    expect(await screen.findByText('No applications yet')).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('a city head has no city filter and does not ask for cities', async () => {
    const sent = fakeBackend({ [`GET ${PATH}`]: { body: page([row()]) } });
    renderView('', false);
    await screen.findAllByText('Gupta Fresh Mart');
    expect(screen.queryByLabelText('City')).not.toBeInTheDocument();
    expect(sent.every((req) => req.path === PATH)).toBe(true);
  });

  it('error: request id and Retry', async () => {
    let fail = true;
    fakeBackend({
      ...cities,
      [`GET ${PATH}`]: () =>
        fail ? { status: 500, body: { status: 500 } } : { body: page([row()]) }
    });
    renderView();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('req_test');
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: /Retry|Try again/ }));
    expect((await screen.findAllByText('Gupta Fresh Mart')).length).toBeGreaterThan(0);
  });
});
