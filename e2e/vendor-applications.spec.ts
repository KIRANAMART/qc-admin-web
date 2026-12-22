import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { E2E_ADMIN } from '../playwright.config';
import {
  allOk,
  application,
  changesRequested,
  event,
  kycFile,
  okDocument,
  page as listPage,
  REQUIRED,
  row
} from '../src/features/vendor-applications/test-utils';
import { smallPdf } from './helpers/small-pdf';

// KAN-318 (VND-F1): list, a real PDF in the viewer, marks and decisions, against a faked /admin/v1.
const API = '**/api/backend/admin/v1';
const LIST = '/dashboard/partners/vendors/onboarding';
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);
const CITY_HEAD = 'city_head@kiranamart.local';

async function login(page: Page, identifier: string) {
  await page.goto('/login?next=%2Fdashboard%2Foverview');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(E2E_ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

/** One application that changes with every action; returns what was sent. */
async function fakeApplications(page: Page, first = application()) {
  const state = { now: first, sent: [] as { path: string; body: unknown }[] };
  await page.route(`${API}/stores/cities?*`, (route) =>
    route.fulfill({ json: { data: [], meta: { total: 0 } } })
  );
  await page.route(`${API}/partners/applications?*`, (route) => {
    const status = new URL(route.request().url()).searchParams.get('status');
    const rows = !status || status === state.now.status ? [row({ status: state.now.status })] : [];
    return route.fulfill({ json: listPage(rows) });
  });
  await page.route(`${API}/partners/applications/a1`, (route) =>
    route.fulfill({ json: { data: state.now } })
  );
  await page.route(`${API}/partners/applications/a1/**`, (route) => {
    const path = new URL(route.request().url()).pathname.split('/a1/')[1]!;
    const body = route.request().postDataJSON() as { mark?: 'ok' | 'needs_change' };
    state.sent.push({ path, body });
    if (path.startsWith('documents/')) {
      const documents = state.now.documents.map((one) =>
        path === `documents/${one.id}` ? { ...okDocument(one.type), mark: body.mark! } : one
      );
      state.now = application({ documents, can_approve: documents.every((d) => d.mark === 'ok') });
    } else if (path === 'approve') {
      state.now = allOk({
        status: 'approved',
        can_decide: false,
        can_approve: false,
        vendor: { id: 'v1', number: 'VND-00042' },
        history: [event({ id: 'e2', status: 'approved', by_name: 'Asha Rao' }), event()]
      });
    } else {
      state.now = application({
        status: 'changes_requested',
        can_decide: false,
        history: [changesRequested, event()]
      });
    }
    return route.fulfill({ json: { data: state.now } });
  });
  await page.route('**/api/vendor-applications/a1/documents/*/file', (route) =>
    route.request().url().includes('address_proof')
      ? route.fulfill({ contentType: 'image/png', body: PNG })
      : route.fulfill({
          contentType: 'application/pdf',
          body: smallPdf(['INCOME TAX DEPARTMENT', 'Page two'])
        })
  );
  return state;
}

/** How much of the drawn page is dark: 0 = an empty white page. */
const darkPixels = (page: Page) =>
  page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    let dark = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i]! < 100 && data[i + 3]! > 200) dark += 1;
    return dark;
  });

test.describe('super admin', () => {
  // One sign-in for both tests: the suite is close to the limit of 5 a minute per account.
  test.describe.configure({ mode: 'serial' });
  let cookies: Awaited<ReturnType<BrowserContext['cookies']>>;
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await login(page, E2E_ADMIN.phone);
    cookies = await page.context().cookies();
    await page.close();
  });
  test.beforeEach(({ context }) => context.addCookies(cookies));

  test('admin checks the files, asks for changes, and approves (VND-W1.1, W1.2)', async ({
    page
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const documents = [
      ...REQUIRED.slice(0, 4).map((type) => okDocument(type)),
      kycFile('address_proof', { mime_type: 'image/png' })
    ];
    documents[1] = kycFile('pan_card');
    const state = await fakeApplications(page, application({ documents }));
    await page.goto(LIST);
    await page
      .getByRole('table', { name: 'Vendor applications' })
      .getByRole('link', { name: 'Gupta Fresh Mart' })
      .click();
    await expect(page).toHaveURL(new RegExp(`${LIST}/a1$`));

    // A real PDF, drawn by pdf.js in its worker.
    const viewer = page.getByRole('region', { name: 'Open file' });
    await expect(viewer.getByText('Page 1 of 2')).toBeVisible();
    await expect.poll(() => darkPixels(page)).toBeGreaterThan(500);
    const width = async () => (await page.locator('canvas').boundingBox())!.width;
    const fitted = await width();
    await viewer.getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(width).toBeCloseTo(fitted * 1.5, 0);
    await viewer.getByRole('button', { name: 'Rotate' }).click();
    await viewer.getByRole('button', { name: 'Next page' }).click();
    await expect(viewer.getByText('Page 2 of 2')).toBeVisible();

    await expect(page.getByRole('button', { name: 'Approve' })).toBeDisabled();
    await viewer.getByRole('button', { name: 'OK', exact: true }).click();
    await expect(page.getByText('4 of 5 OK')).toBeVisible();
    // The last file is a picture; it starts again at 100%.
    await page.getByRole('button', { name: /Address proof/ }).click();
    await expect(viewer.getByText('100%')).toBeVisible();
    await expect(viewer.getByRole('button', { name: 'Next page' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Reject' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Reject application' }).click();
    await expect(dialog.getByRole('combobox', { name: /Reason/ })).toBeFocused();
    await dialog.getByRole('button', { name: 'Cancel' }).click();

    await viewer.getByRole('button', { name: 'OK', exact: true }).click();
    await page.getByRole('button', { name: 'Approve' }).click();
    await dialog.getByRole('button', { name: 'Approve vendor' }).click();
    await expect(page.getByText('Gupta Fresh Mart is now a vendor')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open vendor VND-00042' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reject' })).toHaveCount(0);
    expect(state.sent).toEqual([
      { path: 'documents/d-pan_card', body: { mark: 'ok' } },
      { path: 'documents/d-address_proof', body: { mark: 'ok' } },
      { path: 'approve', body: { submit_count: 1 } }
    ]);
    expect(errors).toEqual([]);
  });

  test('on a phone: full screen file, then a change request', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const state = await fakeApplications(page);
    await page.goto(`${LIST}/a1`);
    await page.getByRole('button', { name: /PAN card/ }).click();
    const dialog = page.getByRole('dialog');
    await expect.poll(() => darkPixels(page)).toBeGreaterThan(500);
    await dialog.getByRole('button', { name: 'Needs change' }).click();
    await expect(dialog.getByText(/^Marked Needs change/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toHaveCount(0);

    await page.getByRole('button', { name: 'Request changes' }).click();
    await dialog.getByRole('combobox', { name: /Reason/ }).click();
    await page.getByRole('option', { name: 'Unreadable' }).click();
    await dialog.getByRole('button', { name: 'Send request' }).click();
    await expect(page.getByText(/^Waiting for the vendor since/)).toBeVisible();
    expect(state.sent.at(-1)).toEqual({
      path: 'request-changes',
      body: {
        submit_count: 1,
        changes: [{ item: 'pan_card', reason: 'unreadable', message: null }]
      }
    });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBe(0);
  });
});

test('a city head only looks; the file route says when the backend is away', async ({ page }) => {
  await fakeApplications(page, application({ can_decide: false, private_masked: true }));
  await login(page, CITY_HEAD);
  await page.goto(`${LIST}/a1`);
  await expect(page.getByRole('heading', { name: 'Gupta Fresh Mart' })).toBeVisible();
  await expect(page.getByRole('button', { name: /PAN card/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);

  // The real route, not the fake: page.request skips page.route.
  const file = await page.request.post('/api/vendor-applications/a1/documents/d1/file');
  expect(file.status()).toBe(502);
  expect(await file.json()).toMatchObject({ code: 'BACKEND_UNAVAILABLE' });
});
