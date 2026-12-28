import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { FeesPage } from '../../fees/components/fees-page';
import {
  changes,
  codChange,
  sampleCod,
  samplePlaces,
  versionConflict
} from '../../settings/test-utils';
import type { CodSetting } from '../../types';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

function open(
  search = '',
  settings: CodSetting[] = sampleCod(),
  routes: Parameters<typeof fakeBackend>[0] = {}
) {
  const sent = fakeBackend({
    'GET /pricing/cod': { body: { data: settings } },
    'GET /pricing/cod/history': { body: changes([codChange()]) },
    'GET /pricing/fees/places': { body: { data: samplePlaces() } },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={`?tab=cod${search}`} hasMemory>
      <FeesPage canViewCities />
    </NuqsTestingAdapter>
  );
  return sent;
}

const panel = async (name: RegExp | string) => within(await screen.findByRole('dialog', { name }));
const table = async () =>
  within(await screen.findByRole('table', { name: 'Cash on delivery in the cities' }));
const menu = async (city: string, item: string) => {
  await userEvent.click((await table()).getByRole('button', { name: `Actions for ${city}` }));
  await userEvent.click(await screen.findByRole('menuitem', { name: item }));
};
const writes = (sent: ReturnType<typeof fakeBackend>) =>
  sent.filter(({ method }) => method !== 'GET');

describe('CodView (PRC-W2.4)', () => {
  it('shows the default, the cities and the payment step of a customer', async () => {
    open();
    const rows = await table();
    expect(rows.getByText('₹3,000')).toBeVisible();
    expect(rows.getByText('1 store')).toBeVisible();
    expect(rows.getByText('Coming soon')).toBeVisible();
    expect(rows.getByText('Only online')).toBeVisible();
    expect(screen.getByText('Payment step in Delhi')).toBeVisible();
    expect(screen.getByText('Only up to ₹2,000')).toBeVisible();
  });

  it('gives a city its own limit', async () => {
    const sent = open('', sampleCod(), {
      'PUT /pricing/cod/cities/del': { body: { data: sampleCod()[2] } }
    });
    await userEvent.click(
      (await table()).getByRole('button', { name: 'Change cash on delivery in Delhi' })
    );
    const form = await panel('Cash on delivery, Delhi');
    expect(form.getByText(/from the default. Delhi then has its own setting/)).toBeVisible();
    const limit = form.getByRole('textbox', { name: /Most to pay/ });
    await userEvent.clear(limit);
    await userEvent.type(limit, '60000');
    await userEvent.click(form.getByRole('button', { name: 'Save' }));
    expect(await form.findByText('Enter 100 to 50,000, whole rupees')).toBeVisible();
    expect(writes(sent)).toEqual([]);
    await userEvent.clear(limit);
    await userEvent.type(limit, '5000');
    expect(form.getByText('Only up to ₹5,000')).toBeVisible();
    await userEvent.type(form.getByRole('textbox', { name: 'Note' }), 'Trusted city');
    await userEvent.click(form.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(writes(sent).map(({ body }) => body)).toEqual([
      { enabled: true, max_order_paise: 500_000, version: 0, note: 'Trusted city' }
    ]);
  });

  it('switches cash off in a city with a warning', async () => {
    const sent = open('&edit=blr', sampleCod(), {
      'PUT /pricing/cod/cities/blr': { body: { data: sampleCod()[1] } }
    });
    const form = await panel('Cash on delivery, Bengaluru');
    await userEvent.click(form.getByRole('switch', { name: 'Customers can pay in cash' }));
    expect(form.getByText('Customers in Bengaluru can then only pay online.')).toBeVisible();
    await userEvent.click(form.getByRole('button', { name: 'Switch off cash' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toMatchObject({
      enabled: false,
      max_order_paise: 300_000,
      version: 2
    });
  });

  it('stops when nobody could pay any more', async () => {
    open(
      '&edit=default',
      sampleCod().map((one) => ({ ...one, may_switch_off: false }))
    );
    const form = await panel('Cash on delivery, all cities');
    expect(form.getByText(/Counts for Delhi. Bengaluru and Pune have their own/)).toBeVisible();
    await userEvent.click(form.getByRole('switch'));
    expect(form.getByText('Online payment is not live yet.')).toBeVisible();
    expect(form.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('offers the new values after a conflict and saves over them', async () => {
    const settings = sampleCod();
    const sent = open('&edit=blr', settings, {
      'PUT /pricing/cod/cities/blr': ({ body }) => {
        if ((body as { version: number }).version !== 2) return { body: { data: settings[1] } };
        settings[1] = { ...settings[1]!, version: 3, max_order_paise: 250_000 };
        return versionConflict;
      }
    });
    const form = await panel(/Bengaluru/);
    const limit = form.getByRole('textbox', { name: /Most to pay/ });
    await userEvent.clear(limit);
    await userEvent.type(limit, '4000');
    await userEvent.click(form.getByRole('button', { name: 'Save' }));
    await userEvent.click(await form.findByRole('button', { name: 'Load the new values' }));
    expect(await form.findByText('Saved now: on, up to ₹2,500.')).toBeVisible();
    expect(limit).toHaveValue('4000');
    await userEvent.click(form.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(2));
    expect(writes(sent)[1]!.body).toMatchObject({ version: 3, max_order_paise: 400_000 });
  });

  it('puts a city back on the default', async () => {
    const sent = open('', sampleCod(), {
      'POST /pricing/cod/cities/blr/remove': { body: { data: sampleCod()[1] } }
    });
    await menu('Bengaluru', 'Back to the default');
    const question = await panel('Use the default in Bengaluru?');
    expect(question.getByText('on, up to ₹2,000')).toBeVisible();
    await userEvent.click(question.getByRole('button', { name: 'Use the default' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toEqual({ version: 2, note: null });
  });

  it('opens the history of one city', async () => {
    const sent = open();
    await menu('Bengaluru', 'Change history');
    const history = await panel('Change history');
    expect(
      await history.findByText('Bengaluru: on, up to ₹2,000 → on, up to ₹3,000')
    ).toBeVisible();
    expect(sent.at(-1)!.search.get('city_id')).toBe('blr');
  });

  it('view only: no buttons', async () => {
    open(
      '',
      sampleCod().map((one) => ({ ...one, may_edit: false }))
    );
    expect((await table()).queryByRole('button')).toBeNull();
    expect(screen.queryByRole('button', { name: /Change the default/ })).toBeNull();
  });

  it('works before the first city is there', async () => {
    open('', sampleCod().slice(0, 1));
    expect(await screen.findByRole('heading', { name: 'No cities yet' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Go to cities' })).toBeVisible();
  });
});
