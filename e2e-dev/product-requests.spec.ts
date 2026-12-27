// KAN-382 (CAT-I3): the approval queue end to end on dev.
// A made-up shop asks for three products through the vendor API. The super admin makes the first one a new product with
// a new brand, adds the shop to it for the second one, and rejects the third. The photos get into the media library, the
// shop gets listings and SMS, and a page that is out of date can't decide again.
// Data: an approved product is on sale and can't be deleted, so every run leaves one hidden product with its two photos
// and its hidden brand, and one test vendor. Settings: e2e-dev/README.md
import { expect, test, type Page } from '@playwright/test';
import { call, signIn } from './admin';
import { devEnv, waitForSms } from './dev-env';
import { runLetters } from './test-catalog';
import { drawPhoto, readyPhoto } from './test-photos';
import { approveApplication, LOCATION, sendApplication } from './test-vendor';
import { newShop, VendorApplicant } from './vendor-applicant';
import { VendorLogin } from './vendor-login';
import { newBarcode, ProductRequester, type OwnRequest } from './vendor-product-request';

const QUEUE = '/dashboard/catalog/approvals';
const run = `${runLetters()} ${runLetters()}`;
const PRODUCT = `Request Snack ${run}`;
const BRAND = `Request Brand ${run}`;
/** Stays for the next run: products on sale use it. Chapter 99 has no goods, so it is not a real HSN code. */
const TAX = { name: 'Request Test Tax', hsn_code: '99990382', gst_rate: 5, note: null };
const photoName = (what: string) =>
  `request-photo-${run}-${what}.jpg`.toLowerCase().replace(' ', '-');

interface Product {
  id: string;
  version: number;
  status: string;
  brand: { id: string } | null;
  pack_sizes: { label: string }[];
  images: { image: { file_name: string } }[];
}

test.describe.serial('product requests on dev (KAN-382)', () => {
  const shop = newShop();
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;
  let vendor: ProductRequester;
  let first: OwnRequest;
  let unwanted: OwnRequest;
  let productId = '';

  const draw = async () => ({
    front: await drawPhoto(page, photoName('front'), { width: 1000, height: 1000, color: 'teal' }),
    back: await drawPhoto(page, photoName('back'), { width: 1000, height: 1000, color: 'tomato' })
  });
  const product = async (): Promise<Product> => {
    const { status, body } = await call(page, 'GET', `/catalog/products/${productId}`);
    expect(status).toBe(200);
    return body.data;
  };

  test.beforeAll(async ({ browser, playwright }) => {
    test.setTimeout(180_000);
    page = await (await browser.newContext()).newPage();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    const search = encodeURIComponent(TAX.name);
    const taxes = await call(page, 'GET', `/catalog/tax-classes?search=${search}&per_page=100`);
    if ((taxes.body.data as { name: string }[]).every(({ name }) => name !== TAX.name)) {
      const made = await call(page, 'POST', '/catalog/tax-classes', TAX);
      expect(made.status, JSON.stringify(made.body)).toBe(201);
    }

    const request = await playwright.request.newContext();
    const applicant = new VendorApplicant(request, shop);
    await sendApplication(page, applicant);
    await approveApplication(page, applicant);
    const owner = new VendorLogin(request, shop.phone);
    await owner.setPassword();
    expect((await owner.signIn()).status).toBe(200);
    const location = await owner.call<{ id: string }>('POST', '/partners/locations', LOCATION);
    expect(location.status, location.code).toBe(201);
    vendor = new ProductRequester(owner, location.data.id);
  });
  test.afterAll(async () => {
    // Also after a failed test: customers never see a test product.
    if (productId) {
      const { version, brand, status } = await product();
      if (status === 'active') {
        const path = `/catalog/products/${productId}/hide`;
        expect((await call(page, 'POST', path, { version })).status).toBe(200);
      }
      const { body } = await call(page, 'GET', `/catalog/brands/${brand!.id}`);
      const { name, price_rule, registered, version: brandVersion } = body.data;
      const hidden = { name, price_rule, registered, version: brandVersion, status: 'hidden' };
      expect((await call(page, 'PATCH', `/catalog/brands/${brand!.id}`, hidden)).status).toBe(200);
    }
    await page?.context().close();
  });

  test('the queue shows a new request with its photos', async () => {
    first = await vendor.send({
      name: PRODUCT,
      brand: BRAND,
      sizes: [
        { size: 100, unit: 'g', mrp_paise: 4000, barcode: newBarcode() },
        { size: 200, unit: 'g', mrp_paise: 7500, barcode: null }
      ],
      ...(await draw())
    });
    unwanted = await vendor.send({
      name: `Unwanted Thing ${run}`,
      brand: BRAND,
      sizes: [{ size: 1, unit: 'kg', mrp_paise: 9900, barcode: null }],
      ...(await draw())
    });

    await page.goto(`${QUEUE}?q=${encodeURIComponent(PRODUCT)}`);
    const row = page.getByRole('table', { name: 'Product requests' }).getByRole('row').nth(1);
    await expect(row).toContainText(PRODUCT);
    await expect(row).toContainText(`${BRAND}, new brand`);
    await expect(row).toContainText(shop.shopName);
    await expect(row).toContainText('Nothing similar');
    await row.getByRole('link', { name: PRODUCT }).click();
    await expect(page).toHaveURL(new RegExp(`${QUEUE}/${first.number}$`));
    const sent = page.getByRole('table', { name: 'What the vendor sent' });
    await expect(sent).toContainText('Not in Brands yet');
    await expect(sent).toContainText('100 g');
    // The private photo really loads.
    await sent.getByRole('button', { name: 'Open photo 1 of the vendor' }).click();
    const large = page.getByRole('dialog').locator('img').first();
    await expect
      .poll(() => large.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(1000);
    await page.keyboard.press('Escape');
  });

  test('approved as a new product with a new brand; an old page is told so', async () => {
    const oldPage = await page.context().newPage();
    await oldPage.goto(`${QUEUE}/${first.number}`);
    await expect(oldPage.getByRole('button', { name: 'Reject', exact: true })).toBeEnabled();

    await page.getByRole('link', { name: 'Approve as new' }).first().click();
    await page.getByRole('button', { name: `Add ${BRAND}` }).click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByLabel('Name', { exact: false }).first()).toHaveValue(BRAND);
    await panel.getByRole('button', { name: /^(Add|Create)/ }).click();
    await expect(page.getByRole('combobox', { name: /^Brand/ })).toContainText(BRAND);
    await page.getByLabel(/^Tax class/).click();
    await page.getByPlaceholder('Search name or HSN code').fill(TAX.hsn_code);
    await page.getByRole('option', { name: new RegExp(TAX.name) }).click();
    await page.getByRole('button', { name: 'Approve and create product' }).click();
    await expect(page.getByText(`${PRODUCT} approved`)).toBeVisible();

    const decided = await vendor.read(first.number);
    expect(decided).toMatchObject({
      status: 'approved',
      decision: 'new_product',
      product: { name: PRODUCT }
    });
    productId = decided.product!.id;

    await oldPage.getByRole('button', { name: 'Reject', exact: true }).click();
    const reject = oldPage.getByRole('dialog');
    await reject.getByRole('combobox', { name: /^Reason/ }).click();
    await oldPage.getByRole('option', { name: 'Photos not usable' }).click();
    await reject.getByRole('button', { name: 'Reject request' }).click();
    await expect(oldPage.getByText(/already decided this request/)).toBeVisible();
    await expect(oldPage.getByRole('button', { name: 'Reject', exact: true })).toBeDisabled();
    await oldPage.close();

    // A price and a stock count are the vendor's next step.
    expect(decided.listings.map(({ status, pack_size: size }) => [size.label, status])).toEqual([
      ['100 g', 'to_finish'],
      ['200 g', 'to_finish']
    ]);
    await waitForSms(shop.phone, new RegExp(`${PRODUCT} is approved`));
  });

  test('the master catalog has it, active and with the photos of the vendor', async () => {
    // Copied into our media library, where the queue worker makes the shop sizes.
    await readyPhoto(page, photoName('front'));
    await readyPhoto(page, photoName('back'));
    await page.goto(`/dashboard/catalog/products?q=${encodeURIComponent(PRODUCT)}`);
    const row = page.getByRole('row').filter({ hasText: PRODUCT });
    await expect(row).toContainText('Active');
    await row.getByRole('link', { name: PRODUCT }).first().click();
    await expect(page.getByRole('heading', { name: PRODUCT })).toBeVisible();
    await expect(page.getByRole('cell', { name: '100 g' })).toBeVisible();
    const saved = await product();
    expect(saved.status).toBe('active');
    expect(saved.images.map(({ image }) => image.file_name)).toEqual([
      photoName('front'),
      photoName('back')
    ]);
  });

  test('the same product again: the vendor is added to it, with a new size', async () => {
    const name = `${PRODUCT} masala`;
    const again = await vendor.send({
      name,
      brand: BRAND,
      sizes: [
        { size: 200, unit: 'g', mrp_paise: 7500, barcode: null },
        { size: 400, unit: 'g', mrp_paise: 14_000, barcode: null }
      ],
      ...(await draw())
    });
    await page.goto(`${QUEUE}/${again.number}`);
    await expect(page.getByRole('table', { name: 'Compare' })).toContainText(PRODUCT);
    await page.getByRole('button', { name: 'Add to existing product' }).first().click();
    const dialog = page.getByRole('dialog');
    const sizes = dialog.getByRole('combobox');
    await expect(sizes.nth(0)).toContainText('Same as 200 g');
    await sizes.nth(1).click();
    await page.getByRole('option', { name: 'Add as a new size' }).click();
    await dialog.getByRole('button', { name: 'Add to this product' }).click();
    await expect(page.getByText(`${shop.shopName} was added to ${PRODUCT}`)).toBeVisible();
    await expect(page.getByText('200 g matched, 400 g added as a new size.')).toBeVisible();

    const saved = await product();
    expect(saved.pack_sizes.map(({ label }) => label)).toEqual(['100 g', '200 g', '400 g']);
    expect(saved.images, 'photos were not asked for').toHaveLength(2);
    const decided = await vendor.read(again.number);
    expect(decided).toMatchObject({ decision: 'added_to_existing', product: { id: productId } });
    expect(decided.sizes.map(({ became }) => became?.new)).toEqual([false, true]);
    await waitForSms(shop.phone, new RegExp(`${name} is approved as ${PRODUCT}`));
  });

  test('a rejected request tells the vendor why and adds nothing', async () => {
    const message = 'The back of the pack is not readable';
    await page.goto(`${QUEUE}/${unwanted.number}`);
    await page.getByRole('button', { name: 'Reject' }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('combobox', { name: /^Reason/ }).click();
    await page.getByRole('option', { name: 'Photos not usable' }).click();
    await dialog.getByLabel(/^Message to vendor/).fill(message);
    await dialog.getByRole('button', { name: 'Reject request' }).click();
    await expect(page.getByText(/^Rejected by .* Photos not usable\./)).toContainText(message);

    expect(await vendor.read(unwanted.number)).toMatchObject({
      status: 'rejected',
      reject_reason: 'photos_not_usable',
      message,
      product: null,
      can_send_again: true
    });
    await waitForSms(shop.phone, new RegExp(`Unwanted Thing ${run} was not added`));
    const search = encodeURIComponent(`Unwanted Thing ${run}`);
    const found = await call(page, 'GET', `/catalog/products?search=${search}`);
    expect(found.body.data).toEqual([]);
  });
});
