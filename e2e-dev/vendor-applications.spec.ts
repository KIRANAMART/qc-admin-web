// KAN-322 (VND-I1): a vendor application from submit to vendor, end to end on dev.
// A made-up shop registers through the public vendor API with real files in the private bucket. The super
// admin finds it, opens the files, asks for one change, checks the new file and approves. The owner gets
// the emails, sets a password with the link and signs in to the new vendor.
// Data: every run leaves one approved vendor "Test Vendor <letters>" with its owner login (vendors are never
// deleted) in "Test City Vendors" (Coming soon, at sea, made once). It has no location, so it sells nothing.
import { expect, test, type Page } from '@playwright/test';
import { smallPdf } from '../e2e/helpers/small-pdf';
import { devEnv, waitForMail, waitForSms } from './dev-env';
import { newShop, VendorApplicant, type KycFile } from './vendor-applicant';

const LIST = '/dashboard/partners/vendors/onboarding';
const CITY = {
  name: 'Test City Vendors',
  code: 'ZZV',
  state: 'Lakshadweep',
  latitude: 10.2,
  longitude: 71.6,
  expected_launch_on: null
};
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);
const pdf = (text: string): KycFile => ({
  name: `${text.toLowerCase().replaceAll(' ', '-')}.pdf`,
  type: 'application/pdf',
  body: smallPdf([text, 'Page two'])
});

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/overview$/);
}

/** Same-origin call through the admin BFF; answers status and body, also for a refused call. */
const call = (page: Page, method: string, path: string, body?: unknown) =>
  page.evaluate(
    async ({ method, path, body }) => {
      const res = await fetch(`/api/backend/admin/v1${path}`, {
        method,
        headers: body === undefined ? undefined : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      return { status: res.status, body: await res.json() };
    },
    { method, path, body }
  );

async function ensureCity(page: Page): Promise<string> {
  const found = await call(page, 'GET', `/stores/cities?per_page=100&search=${CITY.code}`);
  const city = (found.body.data as { id: string; code: string }[]).find(
    (one) => one.code === CITY.code
  );
  if (city) return city.id;
  const made = await call(page, 'POST', '/stores/cities', CITY);
  expect(made.status, JSON.stringify(made.body)).toBe(201);
  return made.body.data.id;
}

/** How much of the drawn page is dark: 0 = an empty white page. */
const darkPixels = (page: Page) =>
  page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    let dark = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i]! < 100 && data[i + 3]! > 200) dark += 1;
    return dark;
  });

test.describe.serial('vendor applications on dev (KAN-322)', () => {
  const shop = newShop();
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;
  let applicant: VendorApplicant;
  let id = '';
  let number = '';

  const viewer = () => page.getByRole('region', { name: 'Open file' });
  const file = (name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) });
  const mark = async (name: string, value: 'OK' | 'Needs change') => {
    await file(name).click();
    const button = viewer().getByRole('button', { name: value, exact: true });
    // Enabled only once the file from the bucket is on screen.
    await expect(button).toBeEnabled({ timeout: 20_000 });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  };

  test.beforeAll(async ({ browser, playwright }) => {
    page = await (await browser.newContext()).newPage();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    applicant = new VendorApplicant(await playwright.request.newContext(), shop);
    await applicant.open();
    await applicant.fillForm(await ensureCity(page));
    await applicant.upload('gst_certificate', pdf('GST CERTIFICATE'));
    await applicant.upload('pan_card', pdf('INCOME TAX DEPARTMENT'));
    await applicant.upload('fssai_licence', pdf('FSSAI LICENCE'));
    await applicant.upload('bank_proof', pdf('OLD STATEMENT'));
    await applicant.upload('address_proof', { name: 'bill.png', type: 'image/png', body: PNG });
    const sent = await applicant.submit();
    expect(sent.status).toBe('submitted');
    id = sent.id;
    number = sent.number!;
  });
  test.afterAll(() => page?.context().close());

  test('a new application is in the list and its files open from the private bucket', async () => {
    await page.goto(`${LIST}?q=${encodeURIComponent(number)}`);
    const table = page.getByRole('table', { name: 'Vendor applications' });
    const row = table.getByRole('row').filter({ hasText: number });
    await expect(row).toContainText(CITY.name);
    await expect(row).toContainText('0 of 5 OK');
    await row.getByRole('link', { name: shop.shopName }).click();
    await expect(page).toHaveURL(new RegExp(`${LIST}/${id}$`));

    // The file reaches the browser through the admin web only: no storage address anywhere.
    const answer = page.waitForResponse((res) => res.url().endsWith('/file'));
    await file('PAN card').click();
    const response = await answer;
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('application/pdf');
    expect(JSON.stringify(response.headers())).not.toMatch(/amz|objectstorage/i);
    await expect(viewer().getByText('Page 1 of 2')).toBeVisible();
    await expect.poll(() => darkPixels(page)).toBeGreaterThan(500);
    await expect(viewer().getByText(shop.pan)).toBeVisible();

    // The bucket is private: the same address without the signature opens nothing.
    const own = await applicant.application();
    const { url } = await applicant.linkTo(own.files[0]!.id);
    const signed = await page.request.get(url);
    expect(signed.status()).toBe(200);
    expect(signed.headers()['content-type']).toBe('application/pdf');
    const bare = new URL(url);
    bare.search = '';
    expect((await page.request.get(bare.href)).ok()).toBe(false);
  });

  test('one file needs a change: the vendor gets the email and sends a new one', async () => {
    for (const name of ['GST certificate', 'PAN card', 'FSSAI licence', 'Address proof']) {
      await mark(name, 'OK');
    }
    await mark('Bank proof', 'Needs change');
    await expect(page.getByText('4 of 5 OK')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Approve' })).toBeDisabled();

    await page.getByRole('button', { name: 'Request changes' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('combobox', { name: /Reason/ }).click();
    await page.getByRole('option', { name: 'Unreadable' }).click();
    await dialog.getByLabel(/Message to vendor/).fill('Please send a newer statement.');
    await dialog.getByRole('button', { name: 'Send request' }).click();
    await expect(page.getByText(/^Waiting for the vendor since/)).toBeVisible();

    const mail = await waitForMail(shop.email, /Please fix 1 thing in your KiranaMart application/);
    expect(mail).toContain(number);
    expect(mail).toContain('Bank proof: Unreadable');
    expect(mail).toMatch(/https?:\/\/[^\s"]+\/application\b/);
    // Free text of staff stays out of emails; the vendor reads it on the status page.
    expect(mail).not.toContain('newer statement');

    const asked = await applicant.application();
    expect(asked.status).toBe('changes_requested');
    expect(asked.open_items).toEqual(['bank_proof']);
    expect(asked.requested_changes).toEqual([
      {
        item: 'bank_proof',
        reason: 'unreadable',
        message: 'Please send a newer statement.',
        fixed: false
      }
    ]);
    await applicant.upload('bank_proof', pdf('NEW STATEMENT'));
    expect((await applicant.submit()).status).toBe('submitted');
  });

  test('approving makes the vendor once and the owner can sign in', async () => {
    await page.goto(`${LIST}/${id}`);
    await expect(page.getByText('4 of 5 OK')).toBeVisible();
    await mark('Bank proof', 'OK');
    await expect(page.getByText('5 of 5 OK')).toBeVisible();
    await page.getByRole('button', { name: 'Approve' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Approve vendor' }).click();
    await expect(page.getByText(`${shop.shopName} is now a vendor`)).toBeVisible();

    // A second approve, from an old tab, changes nothing.
    const again = await call(page, 'POST', `/partners/applications/${id}/approve`, {
      submit_count: 2
    });
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('VENDOR_APPLICATION_ALREADY_DECIDED');
    const vendors = await call(
      page,
      'GET',
      `/partners/vendors?search=${encodeURIComponent(shop.shopName)}`
    );
    expect(vendors.body.data).toHaveLength(1);

    await page.getByRole('link', { name: /^Open vendor VN-\d+$/ }).click();
    await expect(page).toHaveURL(/\/dashboard\/partners\/vendors\/[0-9a-z]{26}$/);
    await expect(page.getByRole('heading', { name: shop.shopName })).toBeVisible();

    // Email and SMS carry the same set-password link; it opens the vendor portal, not the admin web.
    const mail = await waitForMail(shop.email, /You are approved to sell on KiranaMart/);
    const link = /https?:\/\/[^\s"<>]+\/set-password\?token=\w+/.exec(mail)![0];
    expect(await waitForSms(shop.phone, /your shop is approved/)).toContain(link);
    expect(new URL(link).origin).not.toBe(new URL(page.url()).origin);

    const password = `E2e-Vendor-${Date.now()}`;
    const token = new URL(link).searchParams.get('token');
    await applicant.call('POST', '/auth/password/reset', {
      token,
      password,
      password_confirmation: password
    });
    const session = await applicant.call<{ user: { role: string; vendor: { id: string } } }>(
      'POST',
      '/auth/login',
      { identifier: shop.email, password }
    );
    expect(session.user.role).toBe('owner');
    expect(session.user.vendor.id).toBe(new URL(page.url()).pathname.split('/').at(-1));
  });

  test('the audit log has every step, without private numbers', async () => {
    const actions = new Set<string>();
    const entries: unknown[] = [];
    const log = await call(
      page,
      'GET',
      `/access/audit-log?action=vendor_application.*&per_page=100`
    );
    expect(log.status, JSON.stringify(log.body)).toBe(200);
    for (const entry of log.body.data as { action: string; entity_id?: string }[]) {
      if (!JSON.stringify(entry).includes(id)) continue;
      actions.add(entry.action.replace('vendor_application.', ''));
      entries.push(entry);
    }
    for (const step of ['viewed', 'document_opened', 'changes_requested', 'approved']) {
      expect([...actions]).toContain(step);
    }
    const text = JSON.stringify(entries);
    for (const secret of [shop.gstin, shop.pan, shop.account, 'X-Amz-Signature']) {
      expect(text).not.toContain(secret);
    }
  });
});
