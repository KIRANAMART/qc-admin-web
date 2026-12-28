// What a test vendor needs on the admin side (KAN-322, KAN-323): a test city, KYC files, an approval.
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { smallPdf } from '../e2e/helpers/small-pdf';
import { call } from './admin';
import { newShop, VendorApplicant, type KycFile } from './vendor-applicant';

/** Coming soon and at sea, so no customer can order there. Made once. */
export const CITY = {
  name: 'Test City Vendors',
  code: 'ZZV',
  state: 'Lakshadweep',
  latitude: 10.2,
  longitude: 71.6,
  expected_launch_on: null
};
/** A shop of the test vendor, in the test city. It takes no orders until it is switched on. */
export const LOCATION = {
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
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

export const pdf = (text: string): KycFile => ({
  name: `${text.toLowerCase().replaceAll(' ', '-')}.pdf`,
  type: 'application/pdf',
  body: smallPdf([text, 'Page two'])
});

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

/** Fills the whole application, sends it with all five files and returns it. */
export async function sendApplication(page: Page, applicant: VendorApplicant) {
  await applicant.open();
  await applicant.fillForm(await ensureCity(page));
  await applicant.upload('gst_certificate', pdf('GST CERTIFICATE'));
  await applicant.upload('pan_card', pdf('INCOME TAX DEPARTMENT'));
  await applicant.upload('fssai_licence', pdf('FSSAI LICENCE'));
  await applicant.upload('bank_proof', pdf('OLD STATEMENT'));
  await applicant.upload('address_proof', { name: 'bill.png', type: 'image/png', body: PNG });
  const sent = await applicant.submit();
  expect(sent.status).toBe('submitted');
  return sent;
}

/** Approves a sent application through the API (its screens: vendor-applications.spec.ts). Returns the vendor id. */
export async function approveApplication(page: Page, applicant: VendorApplicant): Promise<string> {
  const { id, files } = await applicant.application();
  for (const file of files) {
    const path = `/partners/applications/${id}/documents/${file.id}`;
    const marked = await call(page, 'PATCH', path, { mark: 'ok' });
    expect(marked.status, JSON.stringify(marked.body)).toBe(200);
  }
  const approved = await call(page, 'POST', `/partners/applications/${id}/approve`, {
    submit_count: 1
  });
  expect(approved.status, JSON.stringify(approved.body)).toBe(200);
  const search = encodeURIComponent(applicant.shop.shopName);
  const vendors = await call(page, 'GET', `/partners/vendors?search=${search}`);
  expect(vendors.body.data).toHaveLength(1);
  return vendors.body.data[0].id;
}

export interface TestVendor {
  id: string;
  name: string;
}

/** A vendor of an earlier run, else a new one. For tests that only need some vendor (KAN-450). */
export async function activeTestVendor(
  page: Page,
  request: APIRequestContext
): Promise<TestVendor> {
  const { body } = await call(page, 'GET', '/partners/vendors?status=active&search=Test%20Vendor');
  const found = (body.data as { id: string; shop_name: string }[]).find(({ shop_name: name }) =>
    name.startsWith('Test Vendor ')
  );
  if (found) return { id: found.id, name: found.shop_name };
  const shop = newShop();
  const applicant = new VendorApplicant(request, shop);
  await sendApplication(page, applicant);
  return { id: await approveApplication(page, applicant), name: shop.shopName };
}
