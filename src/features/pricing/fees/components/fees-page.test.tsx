import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  changes,
  deliveryFees,
  extraCharges,
  feeChange,
  samplePlaces,
  versionConflict
} from '../../settings/test-utils';
import type { PlaceFees } from '../../types';
import { FeesPage } from './fees-page';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

function open(search = '', { places = samplePlaces(), routes = {} }: Partial<Options> = {}) {
  const sent = fakeBackend({
    'GET /pricing/fees/places': { body: { data: places } },
    'GET /pricing/fees/history': { body: changes([feeChange()]) },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <FeesPage canViewCities />
    </NuqsTestingAdapter>
  );
  return sent;
}
interface Options {
  places: PlaceFees[];
  routes: Parameters<typeof fakeBackend>[0];
}

const box = (name: string | RegExp) => screen.findByRole('textbox', { name });
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const press = async (name: string | RegExp) => userEvent.click(await button(name));
const type = async (name: string | RegExp, text: string) => {
  const input = await box(name);
  await userEvent.clear(input);
  if (text) await userEvent.type(input, text);
};
const dialog = async (name: string | RegExp) => within(await screen.findByRole('dialog', { name }));
const writes = (sent: ReturnType<typeof fakeBackend>) =>
  sent.filter(({ method }) => method !== 'GET');

beforeAll(() => {
  // The search picker measures its list; jsdom can't.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});

describe('FeesPage (PRC-W2.1, W2.2)', () => {
  beforeEach(() => push.mockClear());

  it('shows the default fees, the example bill and the places that differ', async () => {
    open();
    expect(await box('Step 2, order from')).toHaveValue('99');
    expect(await box('Step 1, order from')).toBeDisabled();
    expect(await box(/Free delivery from/)).toHaveValue('199');
    expect(screen.getByText('For orders up to ₹98.99')).toBeVisible();
    // ₹150 + 15 + 5.
    expect(screen.getByText('₹170.00')).toBeVisible();
    expect(screen.getByText('Add ₹49 more for free delivery')).toBeVisible();
    await press('₹300');
    expect(screen.getByText('Free')).toBeVisible();
    expect(screen.getByText(/Used by 1 of 2 stores/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Save fees' })).toBeNull();
  });

  it('asks before saving, sends paise with the version, and is clean again', async () => {
    const places = samplePlaces();
    const sent = open('', {
      places,
      routes: {
        'PUT /pricing/fees/delivery': () => {
          const delivery = {
            ...places[0]!.delivery,
            version: 4,
            fees: deliveryFees(
              [
                [0, 29],
                [99, 15]
              ],
              249
            )
          };
          places[0] = { ...places[0]!, delivery };
          return { body: { data: places[0] } };
        }
      }
    });
    await type('Step 1, fee', '29');
    await type(/Free delivery from/, '249');
    expect(screen.getByText('You changed the delivery fee.')).toBeVisible();
    await press('Save fees');
    const question = await dialog('Change the delivery fee?');
    expect(question.getByText('₹29')).toBeVisible();
    expect(question.getByText(/Order from ₹99: ₹15, no change/)).toBeVisible();
    expect(
      question.getByText(/Bengaluru and HSR Layout, BLR-04 have their own fees and stay/)
    ).toBeVisible();
    expect(writes(sent)).toEqual([]);
    await userEvent.type(question.getByRole('textbox', { name: 'Note' }), 'Rider cost');
    await userEvent.click(question.getByRole('button', { name: 'Save fees' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(writes(sent).map(({ body }) => body)).toEqual([
      {
        scope_type: 'all',
        scope_id: null,
        version: 3,
        note: 'Rider cost',
        slabs: [
          { from_paise: 0, fee_paise: 2900 },
          { from_paise: 9900, fee_paise: 1500 }
        ],
        free_from_paise: 24_900
      }
    ]);
    expect(screen.queryByRole('button', { name: 'Save fees' })).toBeNull();
    expect(await box('Step 1, fee')).toHaveValue('29');
  });

  it('shows all problems at once and hides the example', async () => {
    const sent = open();
    await type('Step 1, fee', '');
    await press('+ Add a step');
    await type('Step 3, order from', '80');
    await type('Step 3, fee', '10');
    await type(/Free delivery from/, '90');
    await press('Save fees');
    expect(await screen.findByText('3 things need a correction.')).toBeVisible();
    expect(screen.getByText('Enter a fee from 0 to 200, whole rupees')).toBeVisible();
    expect(screen.getByText('Must be more than ₹99, the step before')).toBeVisible();
    expect(screen.getByText('The example comes back when the steps are correct.')).toBeVisible();
    expect(await button('Save fees')).toBeDisabled();
    await press('Remove step 3');
    await type(/Free delivery from/, '199');
    expect(await screen.findByText('1 thing needs a correction.')).toBeVisible();
    expect(writes(sent)).toEqual([]);
  });

  it('warns when bigger orders pay more, and stops at 5 steps', async () => {
    open();
    await type('Step 2, fee', '30');
    expect(screen.getByText('Bigger orders pay a higher fee here.')).toBeVisible();
    await press('+ Add a step');
    await press('+ Add a step');
    await press('+ Add a step');
    expect(await button('+ Add a step')).toBeDisabled();
  });

  it('a refused save (403) keeps what was typed', async () => {
    open('', {
      routes: {
        'PUT /pricing/fees/delivery': {
          status: 403,
          body: { status: 403, code: 'FORBIDDEN', detail: 'You may not change these fees.' }
        }
      }
    });
    await type('Step 1, fee', '29');
    await press('Save fees');
    await userEvent.click(
      (await dialog('Change the delivery fee?')).getByRole('button', { name: 'Save fees' })
    );
    expect(await screen.findByText(/You may not change these fees/)).toBeVisible();
    expect(await box('Step 1, fee')).toHaveValue('29');
  });

  it('after a conflict it loads the new values, keeps the typed ones and saves with the new version', async () => {
    const places = samplePlaces();
    let refused = 0;
    const sent = open('', {
      places,
      routes: {
        'PUT /pricing/fees/delivery': ({ body }) => {
          if ((body as { version: number }).version === 3) {
            refused++;
            places[0] = {
              ...places[0]!,
              delivery: { ...places[0]!.delivery, version: 4, fees: deliveryFees([[0, 27]], 199) }
            };
            return versionConflict;
          }
          return { body: { data: places[0] } };
        }
      }
    });
    await type('Step 1, fee', '29');
    await press('Save fees');
    await userEvent.click((await dialog(/Change/)).getByRole('button', { name: 'Save fees' }));
    expect(await screen.findByText(/Ravi Kumar changed these fees a moment ago/)).toBeVisible();
    expect(await button('Save fees')).toBeDisabled();
    await press('Load the new values');
    expect(await screen.findByText('Saved now: ₹27, free from ₹199.')).toBeVisible();
    expect(await box('Step 1, fee')).toHaveValue('29');
    await press('Save fees');
    await userEvent.click((await dialog(/Change/)).getByRole('button', { name: 'Save fees' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(2));
    expect(refused).toBe(1);
    expect(writes(sent)[1]!.body).toMatchObject({ version: 4 });
  });

  it('a store without own fees is read only until it gets a copy', async () => {
    const sent = open('?place=BLR-01', {
      routes: { 'PUT /pricing/fees/delivery': { body: { data: samplePlaces()[2] } } }
    });
    expect(
      await screen.findByText('Indiranagar, BLR-01 uses the fees of Bengaluru.')
    ).toBeVisible();
    expect(await box('Step 1, fee')).toBeDisabled();
    await press('Set own fees');
    expect(await box('Step 1, fee')).toBeEnabled();
    await press('Save fees');
    const question = await dialog('Set own fees for Indiranagar, BLR-01?');
    await userEvent.click(question.getByRole('button', { name: 'Save fees' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toMatchObject({
      scope_type: 'store',
      scope_id: 's1',
      version: 0,
      free_from_paise: 24_900
    });
  });

  it('removes the own fees of a city after saying what counts then', async () => {
    const sent = open('?place=BLR', {
      routes: { 'POST /pricing/fees/remove-own': { body: { data: samplePlaces()[1] } } }
    });
    await press('Remove own fees');
    const question = await dialog('Remove the fees of Bengaluru?');
    expect(question.getByText('₹199')).toBeVisible();
    expect(question.getByText('HSR Layout, BLR-04 keeps its own fees.')).toBeVisible();
    await userEvent.click(question.getByRole('button', { name: 'Remove own fees' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toEqual({
      kind: 'delivery',
      scope_type: 'city',
      scope_id: 'blr',
      version: 4,
      note: null
    });
  });

  it('asks before another tab when something is not saved', async () => {
    open();
    await type('Step 1, fee', '29');
    await userEvent.click(screen.getByRole('tab', { name: 'Small cart and handling' }));
    const question = await dialog('Leave without saving?');
    await userEvent.click(question.getByRole('button', { name: 'Keep editing' }));
    expect(await box('Step 1, fee')).toHaveValue('29');
    expect(push).not.toHaveBeenCalled();
  });

  it('a city head looks at the default and is sent to the own city', async () => {
    const places = samplePlaces().map((one) => ({ ...one, may_edit: one.city_id === 'blr' }));
    open('', { places });
    expect(await box('Step 1, fee')).toBeDisabled();
    expect(screen.queryByRole('button', { name: '+ Add a step' })).toBeNull();
    await press('Go to Bengaluru');
    expect(await screen.findByText('Own fees')).toBeVisible();
    expect(await box('Step 1, fee')).toHaveValue('30');
    expect(await box('Step 1, fee')).toBeEnabled();
  });

  it('view only: nothing can be changed', async () => {
    open('?place=BLR', { places: samplePlaces().map((one) => ({ ...one, may_edit: false })) });
    expect(await box('Step 1, fee')).toBeDisabled();
    for (const name of ['+ Add a step', 'Remove own fees', 'Save fees', 'Set own fees']) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
  });

  it('an unknown place leads back to all cities', async () => {
    open('?place=NOPE');
    expect(await screen.findByRole('heading', { name: 'Place not found' })).toBeVisible();
    await press('Open the fees of all cities');
    expect(await box('Step 1, fee')).toHaveValue('25');
  });

  it('shows why the fees could not be loaded', async () => {
    open('', { routes: { 'GET /pricing/fees/places': { status: 500 } } });
    expect(await screen.findByText(/load the fees/)).toBeVisible();
  });

  it('saves small cart and handling with one bill before and after', async () => {
    const sent = open('?tab=charges', {
      routes: { 'PUT /pricing/fees/charges': { body: { data: samplePlaces()[0] } } }
    });
    await type(/Small cart fee, ₹/, '25');
    await type(/Handling fee, ₹/, '7');
    expect(screen.getByText('You changed 2 fees.')).toBeVisible();
    expect(screen.getByText('With the saved fees: ₹130.00')).toBeVisible();
    await press('Save fees');
    const question = await dialog('Change these fees?');
    expect(question.getByText('An order of ₹80 pays ₹137.00 instead of ₹130.00.')).toBeVisible();
    await userEvent.click(question.getByRole('button', { name: 'Save fees' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toEqual({
      scope_type: 'all',
      scope_id: null,
      version: 2,
      note: null,
      ...extraCharges({ small_cart_fee_paise: 2500, handling_fee_paise: 700 })
    });
  });

  it('switching a fee off hides its amounts and keeps them', async () => {
    const sent = open('?tab=charges', {
      routes: { 'PUT /pricing/fees/charges': { body: { data: samplePlaces()[0] } } }
    });
    await userEvent.click(await screen.findByRole('switch', { name: 'Handling fee' }));
    expect(screen.queryByRole('textbox', { name: /Handling fee/ })).toBeNull();
    await press('Save fees');
    await userEvent.click((await dialog(/Change/)).getByRole('button', { name: 'Save fees' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toMatchObject({ handling_on: false, handling_fee_paise: 500 });
  });

  it('warns when the small cart fee reaches above free delivery', async () => {
    open('?tab=charges');
    await type(/Orders below/, '249');
    expect(
      screen.getByText('Free delivery starts at ₹199, the small cart fee ends at ₹249.')
    ).toBeVisible();
  });

  it('shows the change history of one place', async () => {
    const sent = open('?history=true');
    const panel = await dialog('Change history');
    expect(await panel.findByText('Free delivery from: ₹199 → ₹249')).toBeVisible();
    expect(panel.getByText('for Bengaluru, by Ravi Kumar')).toBeVisible();
    await userEvent.click(panel.getByRole('combobox', { name: /Place/ }));
    await userEvent.click(await screen.findByRole('option', { name: 'Delhi' }));
    await waitFor(() =>
      expect(sent.at(-1)!.search.toString()).toBe('kind=delivery&scope_type=city&scope_id=del')
    );
  });
});
