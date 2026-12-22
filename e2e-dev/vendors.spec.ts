// KAN-323 (VND-I2): vendors and vendor locations end to end on dev.
// A made-up shop is approved, its owner signs in, adds a location that takes orders and a packer. The super
// admin sees all of it in the vendor list and on the four tabs, and suspends the vendor: every login ends and
// new ones are refused. Reactivating brings back the logins, with the old passwords, and the location.
// Data: every run leaves one active vendor "Test Vendor <letters>" with two logins and one location in
// "Test City Vendors" (Coming soon, at sea). The location is switched off at the end, so it takes no orders.
import { expect, test, type Page } from '@playwright/test';
import { call, signIn } from './admin';
import { devEnv, waitForMail, waitForSms } from './dev-env';
import { approveApplication, CITY, sendApplication } from './test-vendor';
import { newShop, VendorApplicant } from './vendor-applicant';
import { VendorLogin } from './vendor-login';

const LIST = '/dashboard/partners/vendors';
const NOTE = 'Customer sent photos of old milk';
const LOCATION = {
  name: 'Test Jetty Shop',
  building_street: 'Test jetty 2',
  area: 'Test Area',
  pincode: '682555',
  landmark: 'Next to the lighthouse',
  latitude: CITY.latitude,
  longitude: CITY.longitude,
  contact_name: 'Test Contact',
  contact_phone: '9700000554',
  radius_km: 2.5,
  delivery_minutes: 45,
  // Open day and night: the test gives the same answer at any hour.
  hours: Array.from({ length: 7 }, (_, day) => ({ weekday: day + 1, mode: 'all_day' })),
  closures: []
};

test.describe.serial('vendors on dev (KAN-323)', () => {
  const shop = newShop();
  const packerPhone = newShop().phone;
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;
  let owner: VendorLogin;
  let packer: VendorLogin;
  let id = '';
  let locationId = '';

  const table = () => page.getByRole('table', { name: 'Vendors' });
  const row = () => table().getByRole('row').filter({ hasText: shop.shopName });
  const card = (title: string) =>
    page.locator('[data-slot=card]').filter({ has: page.getByText(title, { exact: true }) });
  const openTab = async (name: string) => {
    await page
      .getByRole('navigation', { name: 'Vendor pages' })
      .getByRole('link', { name })
      .click();
  };
  const searchList = (filter = '') =>
    page.goto(`${LIST}?q=${encodeURIComponent(shop.shopName)}${filter}`);

  test.beforeAll(async ({ browser, playwright }) => {
    page = await (await browser.newContext()).newPage();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    const request = await playwright.request.newContext();
    const applicant = new VendorApplicant(request, shop);
    await sendApplication(page, applicant);
    id = await approveApplication(page, applicant);
    owner = new VendorLogin(request, shop.phone);
    packer = new VendorLogin(request, packerPhone);
  });
  test.afterAll(async () => {
    // Also after a failed test: no test vendor stays open for orders.
    if (locationId) await owner.call('POST', `/partners/locations/${locationId}/switch-off`);
    await page?.context().close();
  });

  test('the list and the vendor page show a new vendor, then what the vendor added', async () => {
    await searchList();
    await expect(row()).toContainText(/VN-\d{6}/);
    await expect(row()).toContainText(CITY.name);
    await expect(row()).toContainText('Own delivery');
    await expect(row()).toContainText('Active');
    await expect(row()).toContainText('No location yet');
    await row().getByRole('link', { name: shop.shopName, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${LIST}/${id}$`));
    await expect(card('Ready to sell')).toContainText('the link works 48 hours');

    // The vendor's part, in the vendor portal.
    await owner.setPassword();
    const session = await owner.signIn();
    expect(session.status).toBe(200);
    expect(session.data.user).toMatchObject({ role: 'owner', vendor: { id } });
    const added = await owner.call<{ id: string }>('POST', '/partners/locations', LOCATION);
    expect(added.status, added.code).toBe(201);
    locationId = added.data.id;
    const on = await owner.call('POST', `/partners/locations/${locationId}/switch-on`);
    expect(on.status, on.code).toBe(200);
    const person = { name: 'Test Packer', phone: packerPhone, email: null, role: 'packer' };
    expect((await owner.call('POST', '/access/staff', person)).status).toBe(201);
    await packer.setPassword();
    expect((await packer.signIn()).status).toBe(200);

    await page.reload();
    await expect(page.getByRole('heading', { name: shop.shopName })).toBeVisible();
    await expect(card('Ready to sell').getByRole('img', { name: 'Done' })).toHaveCount(2);
    await expect(card('Business')).toContainText(shop.legalName);
    await expect(card('Business')).toContainText(shop.gstin);
    await expect(card('Owner')).toContainText(shop.owner);
    await expect(card('Owner')).toContainText(shop.email);
    await expect(card('Bank account')).toContainText(shop.account.slice(-4));
    await expect(card('Bank account')).not.toContainText(shop.account);
    await card('Bank account').getByRole('button', { name: 'Show the account number' }).click();
    await expect(card('Bank account')).toContainText(shop.account);
    await expect(card('History')).toContainText(`Location added by ${shop.owner} (vendor)`);

    await openTab('Locations');
    const locations = page.getByRole('table', { name: 'Locations' });
    await expect(locations).toContainText('Test jetty 2, Test Area 682555');
    await expect(locations).toContainText('Within its hours now');
    await expect(locations).toContainText('2.5 km');
    await expect(locations).toContainText('45 min');
    await locations.getByRole('button', { name: LOCATION.name }).click();
    const details = page.getByRole('dialog');
    await expect(details).toContainText('Open 24 hours');
    await expect(details).toContainText('Test Contact, +91 97••• ••554');
    await expect(details).toContainText('Next to the lighthouse');
    await page.keyboard.press('Escape');
    await expect(details).toHaveCount(0);

    await openTab('Delivery areas');
    const areas = page.getByRole('list', { name: 'Delivery areas' });
    await expect(areas).toContainText('2.5 km around the shop, in 45 min');
    await expect(areas).toContainText('Open');

    await openTab('Staff');
    const staff = page.getByRole('table', { name: 'Staff' });
    await expect(staff.getByRole('row').filter({ hasText: shop.owner })).toContainText('Owner');
    const packerRow = staff.getByRole('row').filter({ hasText: 'Test Packer' });
    await expect(packerRow).toContainText('Active');
    await expect(packerRow).not.toContainText('Never');
    // Masked: only the owner sees the mobiles of the staff.
    await expect(packerRow).toContainText(packerPhone.slice(-3));
    await expect(staff).not.toContainText(packerPhone.slice(-5));
  });

  test('suspending ends every login of the vendor and refuses new ones', async () => {
    expect((await owner.me()).status).toBe(200);
    expect((await packer.me()).status).toBe(200);

    await page.goto(`${LIST}/${id}`);
    await page.getByRole('button', { name: 'Suspend', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: 'Suspend vendor' })).toBeDisabled();
    await dialog.getByRole('combobox', { name: /Reason/ }).click();
    await page.getByRole('option', { name: 'Food safety' }).click();
    await dialog.getByLabel(/Internal note/).fill(NOTE);
    await dialog.getByRole('button', { name: 'Suspend vendor' }).click();
    await expect(page.getByText(`${shop.shopName} is suspended`)).toBeVisible();
    await expect(page.getByText(/^Suspended by .+Staff can't sign in/)).toBeVisible();
    await expect(page.getByText(`Internal note: "${NOTE}"`).first()).toBeVisible();

    for (const person of [owner, packer]) {
      expect((await person.me()).status, 'the open session has ended').toBe(401);
      expect((await person.refresh()).status, 'it can not be renewed').toBe(401);
      expect(await person.signIn()).toMatchObject({ status: 403, code: 'VENDOR_SUSPENDED' });
    }

    // The owner reads why, but never the note for staff.
    const sms = await waitForSms(shop.phone, /is paused/);
    const mail = await waitForMail(shop.email, /is paused/);
    for (const message of [sms, mail]) {
      expect(message).toContain('Food safety');
      expect(message).not.toContain(NOTE);
    }

    // A second suspend, from an old tab, changes nothing.
    const again = await call(page, 'POST', `/partners/vendors/${id}/suspend`, {
      reason: 'bad_service',
      note: null
    });
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('VENDOR_ALREADY_SUSPENDED');

    await searchList('&status=active');
    await expect(page.getByText('No vendors match')).toBeVisible();
    await searchList('&status=suspended');
    await expect(row()).toContainText('Food safety, ');
  });

  test('reactivating from the list restores the logins and the location', async () => {
    await searchList();
    await row()
      .getByRole('button', { name: `Actions for ${shop.shopName}` })
      .click();
    await page.getByRole('menuitem', { name: 'Reactivate' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('It was suspended for: Food safety');
    await dialog.getByRole('button', { name: 'Reactivate vendor' }).click();
    await expect(page.getByText(`${shop.shopName} is active again`)).toBeVisible();
    await expect(row()).toContainText('Active');
    await expect(row()).not.toContainText('Food safety');

    for (const person of [owner, packer]) {
      expect((await person.me()).status, 'the old session stays ended').toBe(401);
      expect((await person.signIn()).status, 'the old password works').toBe(200);
      expect((await person.me()).status).toBe(200);
    }
    expect(await waitForSms(shop.phone, /is active again/)).toContain('your old password');
    await waitForMail(shop.email, /is active again/);

    await row().getByRole('link', { name: shop.shopName, exact: true }).click();
    await expect(page.getByRole('button', { name: 'Suspend', exact: true })).toBeVisible();
    await expect(page.getByText(/Staff can't sign in/)).toHaveCount(0);
    const history = card('History').getByRole('listitem');
    await expect(history.nth(0)).toContainText('Reactivated by');
    await expect(history.nth(1)).toContainText('Suspended by');
    await expect(history.nth(1)).toContainText('Food safety');
    // It takes orders again without the vendor doing anything.
    await openTab('Locations');
    await expect(page.getByText('1 location: 1 open.')).toBeVisible();
  });

  test('the audit log has every step, without private numbers', async () => {
    const log = await call(page, 'GET', '/access/audit-log?action=vendor.*&per_page=100');
    expect(log.status, JSON.stringify(log.body)).toBe(200);
    const entries = (log.body.data as { action: string }[]).filter((entry) =>
      JSON.stringify(entry).includes(id)
    );
    const count = (action: string) => entries.filter((entry) => entry.action === action).length;
    expect(count('vendor.suspended'), 'the refused second suspend is not a change').toBe(1);
    expect(count('vendor.reactivated')).toBe(1);
    expect(count('vendor.bank_account_shown')).toBe(1);
    expect(count('vendor.viewed')).toBeGreaterThan(0);
    const text = JSON.stringify(entries);
    for (const secret of [shop.gstin, shop.pan, shop.account]) expect(text).not.toContain(secret);
  });
});
