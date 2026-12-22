import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { allOk, application, changesRequested, event, kycFile, okDocument } from '../test-utils';
import type { VendorApplication } from '../types';
import { ApplicationReview } from './application-review';

const mobile = vi.hoisted(() => ({ value: false }));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => mobile.value }));
const toastFn = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: toastFn
}));
// jsdom has no canvas; drawing is covered by the Playwright test with a real PDF.
const files = vi.hoisted(() => ({ broken: false }));
vi.mock('../lib/open-file', () => ({
  openFile: () =>
    files.broken
      ? Promise.reject(new Error('damaged'))
      : Promise.resolve({ pages: 2, draw: () => Promise.resolve(), close: () => undefined })
}));

const PATH = '/partners/applications/a1';
const problem = (status: number, code: string, detail: string) => ({
  status,
  body: { status, code, detail }
});
const filePath = (type: string) => `POST /api/vendor-applications/a1/documents/d-${type}/file`;

type Routes = Parameters<typeof fakeBackend>[0];

/** The application as the backend has it now; tests change `state.now`. */
function backend(first: VendorApplication, more: Routes = {}) {
  const state = { now: first };
  const allFiles = Object.fromEntries(
    first.required_documents.map((type) => [filePath(type), { body: {} }])
  );
  const sent = fakeBackend({
    [`GET ${PATH}`]: () => ({ body: { data: state.now } }),
    ...allFiles,
    ...more
  });
  // Files are fetched by path; the fake backend reads Request objects.
  const answer = fetch;
  vi.stubGlobal('fetch', (input: string | Request, init?: RequestInit) =>
    answer(typeof input === 'string' ? new Request(`http://localhost${input}`, init) : input)
  );
  /** A route that saves `next` and answers with it. */
  const becomes = (next: VendorApplication) => () => {
    state.now = next;
    return { body: { data: next } };
  };
  return { state, sent, becomes };
}
const open = async (first: VendorApplication, more?: Routes) => {
  const server = backend(first, more);
  renderWithQuery(<ApplicationReview id='a1' />);
  await screen.findByRole('heading', { name: 'Gupta Fresh Mart' });
  return server;
};
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const dialog = () => within(screen.getByRole('dialog'));
const pick = async (combobox: RegExp, option: string, index = 0) => {
  await userEvent.click(dialog().getAllByRole('combobox', { name: combobox })[index]!);
  await userEvent.click(await screen.findByRole('option', { name: option }));
};
const DECIDED = problem(
  409,
  'VENDOR_APPLICATION_ALREADY_DECIDED',
  'Asha Rao already approved this application.'
);

describe('ApplicationReview (VND-W1.2)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile.value = false;
    files.broken = false;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
  });
  afterEach(() => {
    // Unmount first: a late render would still need the ResizeObserver above.
    cleanup();
    vi.unstubAllGlobals();
  });

  it('opens the first unchecked file beside the details; Approve waits for all files', async () => {
    const { sent } = await open(application());
    expect(screen.getByText('VA-000131 · Bengaluru · Submitted 20 Dec 2026')).toBeInTheDocument();
    const viewer = within(screen.getByRole('region', { name: 'Open file' }));
    expect(viewer.getByText('PAN card')).toBeInTheDocument();
    expect(await viewer.findByText('Page 1 of 2')).toBeInTheDocument();
    expect(button('Approve')).toBeDisabled();
    expect(button('Approve')).toHaveAccessibleDescription('4 files left before you can approve');
    expect(screen.getByText(/^Bank name differs from legal name/)).toBeInTheDocument();
    // One audit entry for the page and one for the file.
    expect(sent.map((req) => `${req.method} ${req.path}`)).toEqual([
      `GET ${PATH}`,
      filePath('pan_card')
    ]);
  });

  it('a file can be marked once it is open, and the mark taken back', async () => {
    const marked = application({
      documents: [okDocument('gst_certificate'), okDocument('pan_card'), kycFile('bank_proof')]
    });
    const server = backend(application());
    const { sent } = backend(application(), {
      [`PATCH ${PATH}/documents/d-pan_card`]: server.becomes(marked)
    });
    renderWithQuery(<ApplicationReview id='a1' />);
    await screen.findByText('Page 1 of 2');
    await userEvent.click(button('OK'));
    await waitFor(() => expect(button('OK')).toHaveAttribute('aria-pressed', 'true'));
    expect(screen.getByText('2 of 5 OK')).toBeInTheDocument();
    expect(screen.getByText(/^Marked OK by Meera Shah/)).toBeInTheDocument();
    await userEvent.click(button('OK'));
    const marks = sent.filter((req) => req.method === 'PATCH').map((req) => req.body);
    expect(marks).toEqual([{ mark: 'ok' }, { mark: 'to_check' }]);
  });

  it("a file that doesn't open can't be marked; Try again asks for it again", async () => {
    files.broken = true;
    const { sent } = await open(application());
    expect(await screen.findByText("This file didn't open")).toBeInTheDocument();
    expect(button('OK')).toHaveAttribute('aria-disabled', 'true');
    files.broken = false;
    await userEvent.click(button('Try again'));
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    expect(sent.filter((req) => req.path.endsWith('/file'))).toHaveLength(2);
  });

  it('shows the account number only when asked', async () => {
    const { sent } = await open(application(), {
      [`POST ${PATH}/reveal-bank-account`]: { body: { data: { account_number: '50100012344321' } } }
    });
    expect(screen.queryByText('50100012344321')).not.toBeInTheDocument();
    await userEvent.click(button('Show the account number'));
    expect(await screen.findByText('50100012344321')).toBeInTheDocument();
    expect(sent.filter((req) => req.path.endsWith('reveal-bank-account'))).toHaveLength(1);
  });

  it('approve asks first, then shows the vendor', async () => {
    const approved = allOk({
      status: 'approved',
      can_decide: false,
      can_approve: false,
      vendor: { id: 'v1', number: 'VND-00042' } as VendorApplication['vendor'],
      history: [event({ id: 'e2', status: 'approved', by_name: 'Meera Shah' }), event()]
    });
    const { sent } = await open(allOk(), {
      [`POST ${PATH}/approve`]: { body: { data: approved } }
    });
    await userEvent.click(button('Approve'));
    expect(dialog().getByText(/valid 48 hours/)).toBeInTheDocument();
    await userEvent.click(dialog().getByRole('button', { name: 'Approve vendor' }));
    expect(await screen.findByText(/^Approved by Meera Shah/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open vendor VND-00042' })).toHaveAttribute(
      'href',
      '/dashboard/partners/vendors/v1'
    );
    expect(sent.at(-1)?.body).toEqual({ submit_count: 1 });
    expect(toastFn.success).toHaveBeenCalledWith('Gupta Fresh Mart is now a vendor');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Mark this file' })).not.toBeInTheDocument();
  });

  it('a used mobile number stays in the dialog', async () => {
    await open(allOk(), {
      [`POST ${PATH}/approve`]: problem(409, 'VENDOR_LOGIN_PHONE_TAKEN', 'This mobile is taken.')
    });
    await userEvent.click(button('Approve'));
    await userEvent.click(dialog().getByRole('button', { name: 'Approve vendor' }));
    const alert = await dialog().findByRole('alert');
    expect(alert).toHaveTextContent('This mobile is taken.');
    expect(alert).toHaveTextContent('req_test');
  });

  it('someone else was first: everything locks until Reload', async () => {
    const { state, sent } = await open(allOk(), { [`POST ${PATH}/approve`]: DECIDED });
    await userEvent.click(button('Approve'));
    await userEvent.click(dialog().getByRole('button', { name: 'Approve vendor' }));
    expect(await screen.findByText(DECIDED.body.detail)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    for (const name of ['Approve', 'Request changes', 'Reject']) {
      expect(button(name)).toBeDisabled();
    }
    state.now = allOk({ status: 'approved', can_decide: false, history: [event()] });
    await userEvent.click(button('Reload'));
    await waitFor(() => expect(screen.queryByText(DECIDED.body.detail)).not.toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
    expect(sent.filter((req) => req.method === 'GET')).toHaveLength(2);
  });

  it('reject needs a reason, and a note for a fake document', async () => {
    const rejected = application({
      status: 'rejected',
      can_decide: false,
      history: [
        event({
          id: 'e2',
          status: 'rejected',
          by_name: 'Meera Shah',
          reject_reason: 'fake_document',
          note: 'Edited PDF'
        })
      ]
    });
    const { sent } = await open(application(), {
      [`POST ${PATH}/reject`]: { body: { data: rejected } }
    });
    await userEvent.click(button('Reject'));
    const submit = () => dialog().getByRole('button', { name: 'Reject application' });
    await userEvent.click(submit());
    expect(await dialog().findByText('Pick a reason', { selector: '[role=alert]' })).toBeVisible();
    await pick(/Reason/, 'Fake or altered document');
    await userEvent.click(submit());
    expect(await dialog().findByText('Write an internal note for this reason')).toBeVisible();
    expect(sent.some((req) => req.path.endsWith('/reject'))).toBe(false);
    await userEvent.type(dialog().getByLabelText(/Internal note/), 'Edited PDF');
    await userEvent.click(submit());
    expect(await screen.findByText(/^Rejected by Meera Shah/)).toBeInTheDocument();
    expect(sent.at(-1)?.body).toEqual({
      submit_count: 1,
      reason: 'fake_document',
      note: 'Edited PDF'
    });
  });

  it('request changes starts with the marked files, which stay; more can be added', async () => {
    const marked = application({
      documents: [kycFile('pan_card', { mark: 'needs_change' }), okDocument('gst_certificate')]
    });
    const waiting = application({
      status: 'changes_requested',
      can_decide: false,
      history: [changesRequested, event()]
    });
    const { sent } = await open(marked, {
      [`POST ${PATH}/request-changes`]: { body: { data: waiting } }
    });
    await userEvent.click(button('Request changes'));
    expect(dialog().getByRole('region', { name: 'PAN card' })).toBeInTheDocument();
    expect(dialog().queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
    await pick(/Reason/, 'Unreadable');

    await userEvent.click(dialog().getByRole('button', { name: 'Ask to change something else' }));
    await userEvent.click(dialog().getByRole('combobox', { name: /What must change/ }));
    expect(screen.queryByRole('option', { name: 'PAN card' })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('option', { name: 'Shop address' }));
    await pick(/Reason/, 'Other', 1);
    await userEvent.click(dialog().getByRole('button', { name: 'Send request' }));
    expect(
      await dialog().findByText('Write a message when the reason is Other')
    ).toBeInTheDocument();
    await userEvent.type(dialog().getAllByLabelText(/Message to vendor/)[1]!, 'Add the floor');
    await userEvent.click(dialog().getByRole('button', { name: 'Send request' }));

    expect(await screen.findByText(/^Waiting for the vendor since/)).toBeInTheDocument();
    expect(sent.at(-1)?.body).toEqual({
      submit_count: 1,
      changes: [
        { item: 'pan_card', reason: 'unreadable', message: null },
        { item: 'shop_address', reason: 'other', message: 'Add the floor' }
      ]
    });
  });

  it('sent again: says which file is new', async () => {
    await open(
      application({
        submit_count: 2,
        documents: [
          okDocument('gst_certificate'),
          kycFile('fssai_licence', { uploaded_at: '2026-12-22T04:00:00Z' })
        ],
        history: [event({ id: 'e3', submit_count: 2 }), changesRequested, event()]
      })
    );
    expect(screen.getByText('The vendor sent 1 new file.')).toBeInTheDocument();
    expect(screen.getByText(/FSSAI licence needs checking again/)).toBeInTheDocument();
  });

  it('a replaced file locks the page', async () => {
    await open(application(), {
      [`PATCH ${PATH}/documents/d-pan_card`]: problem(404, 'NOT_FOUND', 'Not found.')
    });
    await screen.findByText('Page 1 of 2');
    await userEvent.click(button('OK'));
    expect(
      await screen.findByText('This file is not the newest one any more.')
    ).toBeInTheDocument();
    expect(button('Reload')).toBeInTheDocument();
  });

  it('a mark that was not saved is said in a toast', async () => {
    await open(application(), {
      [`PATCH ${PATH}/documents/d-pan_card`]: { status: 500, body: { status: 500 } }
    });
    await screen.findByText('Page 1 of 2');
    await userEvent.click(button('Needs change'));
    await waitFor(() =>
      expect(toastFn.error).toHaveBeenCalledWith("Couldn't save the mark. Try again.", {
        description: 'Request id: req_test'
      })
    );
    expect(toastFn.error).toHaveBeenCalledTimes(1);
  });

  it('view only: masked, no files and no decision', async () => {
    const { sent } = await open(application({ can_decide: false, private_masked: true }));
    expect(screen.getByRole('button', { name: /PAN card/ })).toBeDisabled();
    expect(screen.getByText(/Only staff who can approve vendors/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Open file' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Approve|Show the account/ })).toBeNull();
    expect(sent).toHaveLength(1);
  });

  it('on a phone a file opens full screen, with the next file one tap away', async () => {
    mobile.value = true;
    const { sent } = await open(application());
    expect(sent).toHaveLength(1);
    await userEvent.click(button(/PAN card/));
    expect(dialog().getByText('2 of 5')).toBeInTheDocument();
    await dialog().findByText('Page 1 of 2');
    await userEvent.click(dialog().getByRole('button', { name: 'FSSAI licence' }));
    expect(await dialog().findByText('3 of 5')).toBeInTheDocument();
    expect(sent.at(-1)?.path).toContain('d-fssai_licence');
  });

  it('not found has no Retry; other errors do', async () => {
    fakeBackend({});
    const { unmount } = renderWithQuery(<ApplicationReview id='a1' />);
    expect(await screen.findByText('Application not found')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Retry|Try again/ })).not.toBeInTheDocument();
    unmount();
    fakeBackend({ [`GET ${PATH}`]: { status: 500, body: { status: 500 } } });
    renderWithQuery(<ApplicationReview id='a1' />);
    expect(await screen.findByRole('button', { name: /Retry|Try again/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to applications' })).toBeInTheDocument();
  });
});
