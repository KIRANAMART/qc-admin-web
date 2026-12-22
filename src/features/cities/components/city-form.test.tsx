import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { city, cityPage } from '../test-utils';
import { CityEdit } from './city-edit';
import { CityForm } from './city-form';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
const toastFn = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: toastFn
}));

// The state search (cmdk) uses two browser features jsdom doesn't have.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => undefined;
});

const LIST = '/dashboard/stores/cities';
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));

async function pickState(state: string) {
  await userEvent.click(screen.getByRole('combobox', { name: /State/ }));
  await userEvent.click(await screen.findByRole('option', { name: state }));
}

async function fill() {
  await userEvent.type(screen.getByLabelText(/City name/), 'Pune');
  await pickState('Maharashtra');
  await userEvent.type(screen.getByLabelText(/^Code/), 'pnq');
  await userEvent.type(screen.getByLabelText(/latitude/), '18.5204');
  await userEvent.type(screen.getByLabelText(/longitude/), '73.8567');
}

const problem = (status: number, code: string, detail: string) => ({
  status,
  body: { status, code, detail }
});
const ready = { can_go_live: true, stores: { open: 1, total: 2 } };

describe('CityForm (STR-W1.2)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('create: checks on submit, focuses the first wrong field and sends nothing', async () => {
    const sent = fakeBackend({});
    renderWithQuery(<CityForm canEdit />);
    expect(screen.getByRole('radio', { name: 'Live' })).toHaveAttribute('aria-disabled', 'true');
    await userEvent.type(screen.getByLabelText(/City name/), 'B');
    expect(screen.queryByText('Enter 2 to 60 letters')).not.toBeInTheDocument();
    await click('Create city');
    expect(await screen.findByText('Enter 2 to 60 letters')).toBeInTheDocument();
    // The empty select says "Pick a state" too, so look at the messages.
    expect(screen.getAllByRole('alert').map((el) => el.textContent)).toContain('Pick a state');
    expect(screen.getByText('Use exactly 3 letters')).toBeInTheDocument();
    expect(screen.getAllByText('Enter a point inside India')).toHaveLength(2);
    await waitFor(() => expect(screen.getByLabelText(/City name/)).toHaveFocus());
    expect(sent).toHaveLength(0);
    // After the first submit it checks on every change.
    await userEvent.type(screen.getByLabelText(/City name/), 'hopal');
    await waitFor(() =>
      expect(screen.queryByText('Enter 2 to 60 letters')).not.toBeInTheDocument()
    );
  });

  it('create: sends the city, toasts and opens the list', async () => {
    const sent = fakeBackend({ 'POST /stores/cities': { status: 201, body: { data: city() } } });
    renderWithQuery(<CityForm canEdit />);
    await fill();
    await click('Create city');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(LIST));
    expect(sent[0]!.body).toMatchObject({ name: 'Pune', state: 'Maharashtra', code: 'PNQ' });
    expect(toastFn.success).toHaveBeenCalledWith('Pune added');
  });

  it('create: a taken name links to that city, and changing only the state saves', async () => {
    let taken = true;
    fakeBackend({
      'GET /stores/cities': { body: cityPage([city({ code: 'PUN' })]) },
      'POST /stores/cities': () =>
        taken
          ? {
              status: 400,
              body: {
                code: 'VALIDATION_FAILED',
                errors: [{ field: 'name', message: 'Pune, Maharashtra already exists.' }]
              }
            }
          : { status: 201, body: { data: city({ state: 'Goa' }) } }
    });
    renderWithQuery(<CityForm canEdit />);
    await fill();
    await click('Create city');
    expect(await screen.findByText('Pune, Maharashtra already exists.')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Open Pune' })).toHaveAttribute(
      'href',
      `${LIST}/pnq/edit`
    );
    expect(screen.getByLabelText(/City name/)).toHaveValue('Pune');
    expect(router.push).not.toHaveBeenCalled();

    taken = false;
    await pickState('Goa');
    await click('Create city');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(LIST));
  });

  it('edit, not ready: Live and the code are locked and the banner says why', () => {
    renderWithQuery(<CityForm city={city()} onReload={vi.fn()} />);
    expect(screen.getByText('Not ready to go live.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View Pune stores' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Live' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByLabelText(/^Code/)).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });

  it('edit: other changes save without a question; undoing them turns Save off', async () => {
    const sent = fakeBackend({ 'PATCH /stores/cities/pnq': { body: { data: city() } } });
    renderWithQuery(<CityForm city={city()} onReload={vi.fn()} />);
    const name = screen.getByLabelText(/City name/);
    await userEvent.type(name, 'x');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
    await userEvent.type(name, '{Backspace}');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    await userEvent.type(name, ' City');
    await click('Save changes');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(LIST));
    expect(sent[0]!.body).toMatchObject({ name: 'Pune City', status: 'coming_soon', version: 3 });
    expect(toastFn.success).toHaveBeenCalledWith('Changes saved');
  });

  it('edit: going live asks first', async () => {
    const sent = fakeBackend({
      'PATCH /stores/cities/pnq': { body: { data: city({ status: 'live' }) } }
    });
    renderWithQuery(<CityForm city={city(ready)} onReload={vi.fn()} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Live' }));
    await click('Save changes');
    expect(await screen.findByRole('dialog')).toHaveTextContent('Take Pune live?');
    expect(sent).toHaveLength(0);
    await click('Go live');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(LIST));
    expect(sent[0]!.body).toMatchObject({ status: 'live' });
    expect(toastFn.success).toHaveBeenCalledWith('Pune is live');
  });

  it('edit: switching off asks first, and Cancel sends nothing', async () => {
    const sent = fakeBackend({});
    const live = city({ status: 'live', stores: { open: 5, total: 6 } });
    renderWithQuery(<CityForm city={live} onReload={vi.fn()} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Coming soon' }));
    await click('Save changes');
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Stop orders in Pune?');
    expect(dialog).toHaveTextContent('5 stores open now');
    expect(screen.getByRole('button', { name: 'Stop new orders' })).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Cancel' }).at(-1)!);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent).toHaveLength(0);
  });

  it('edit: no store ready any more puts the status back to Coming soon', async () => {
    fakeBackend({
      'PATCH /stores/cities/pnq': problem(409, 'CITY_NOT_READY', 'No store in Pune is ready.')
    });
    renderWithQuery(<CityForm city={city(ready)} onReload={vi.fn()} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Live' }));
    await click('Save changes');
    await screen.findByRole('dialog');
    await click('Go live');
    expect(await screen.findByText('No store in Pune is ready.')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Coming soon' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it('edit: 5xx toasts with the request id and keeps the form', async () => {
    fakeBackend({ 'PATCH /stores/cities/pnq': problem(500, 'SERVER_ERROR', 'Server error') });
    renderWithQuery(<CityForm city={city()} onReload={vi.fn()} />);
    await userEvent.type(screen.getByLabelText(/City name/), ' City');
    await click('Save changes');
    await waitFor(() =>
      expect(toastFn.error).toHaveBeenCalledWith(
        'Server error',
        expect.objectContaining({ description: 'Request id: req_test' })
      )
    );
    expect(screen.getByLabelText(/City name/)).toHaveValue('Pune City');
  });

  it('Cancel asks before throwing away changes', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderWithQuery(<CityForm city={city()} onReload={vi.fn()} />);
    await userEvent.type(screen.getByLabelText(/City name/), 'x');
    await click('Cancel');
    expect(confirm).toHaveBeenCalledWith('Discard changes?');
    expect(router.push).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    await click('Cancel');
    expect(router.push).toHaveBeenCalledWith(LIST);
    confirm.mockRestore();
  });
});

describe('CityEdit', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('changed by someone else: Reload shows and saves the new version', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    let current = city({ name: 'Pune', version: 3 });
    const sent = fakeBackend({
      'GET /stores/cities/pnq': () => ({ body: { data: current } }),
      'PATCH /stores/cities/pnq': (req) =>
        (req.body as { version: number }).version === current.version
          ? { body: { data: current } }
          : problem(409, 'CITY_VERSION_CONFLICT', 'Changed')
    });
    renderWithQuery(<CityEdit id='pnq' />);
    expect(screen.getByRole('status', { name: 'Loading city' })).toBeInTheDocument();
    await userEvent.type(await screen.findByLabelText(/City name/), 'x');
    current = city({ name: 'Poona', version: 4 });
    await click('Save changes');
    expect(await screen.findByText(/This city was updated by someone else/)).toBeInTheDocument();
    await click('Reload');
    await waitFor(() => expect(screen.getByLabelText(/City name/)).toHaveValue('Poona'));
    await userEvent.type(screen.getByLabelText(/City name/), 'x');
    await click('Save changes');
    await waitFor(() => expect(router.push).toHaveBeenCalledWith(LIST));
    expect(sent.at(-1)!.body).toMatchObject({ name: 'Poonax', version: 4 });
  });

  it('404 shows City not found without Retry; 5xx offers Retry', async () => {
    fakeBackend({ 'GET /stores/cities/bad': { status: 500 } });
    const { unmount } = renderWithQuery(<CityEdit id='gone' />);
    expect(await screen.findByRole('heading', { name: 'City not found' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    unmount();
    renderWithQuery(<CityEdit id='bad' />);
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to cities' })).toHaveAttribute('href', LIST);
  });
});
