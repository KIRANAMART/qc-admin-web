// KAN-381 (CAT-I2): a product with pack sizes and photos end to end on dev, and its pictures through the image CDN.
// The super admin makes a product in the real form. The photos go browser -> admin web -> private bucket; the queue
// worker makes the shop sizes; the shop gets them from Cloudflare (qc-infra-terraform docs/image-cdn.md).
// Data: "Test Product <letters>" and photos "test-photo-<letters>-...". The product stays a draft, so customers never
// see it, and everything is deleted at the end. Settings: e2e-dev/README.md
import { expect, test, type Page } from '@playwright/test';
import { call, signIn } from './admin';
import { devEnv } from './dev-env';
import { deleteTestRecords, runLetters } from './test-catalog';
import {
  deleteTestPhotos,
  drawPhoto,
  isSignedLink,
  photoName,
  readyPhoto,
  sideOf,
  type Sizes
} from './test-photos';

const CATALOG = '/dashboard/catalog';
const run = runLetters();
const PRODUCT = `Test Product ${run}`;
const BRAND = `Test Brand ${run}`;
const TAX = `Test Tax ${run}`;
/** Not a real HSN code: chapter 99 has no goods. */
const HSN = `9999${String(Math.floor(Math.random() * 10_000)).padStart(4, '0')}`;
const FRONT = photoName(run, 'front');
const BACK = photoName(run, 'back');
const MB = 1024 * 1024;

const add = async (page: Page, path: string, body: object) => {
  const made = await call(page, 'POST', `/catalog/${path}`, body);
  expect(made.status, `${path}: ${JSON.stringify(made.body)}`).toBe(201);
};

const openPhoto = async (page: Page, name: string) => {
  await page.goto(`${CATALOG}/media?q=${encodeURIComponent(name)}`);
  await page.getByRole('button', { name: new RegExp(`^(Working on it)?\\s*${name}`) }).click();
  return page.getByRole('dialog', { name });
};

test.describe.serial('products and photos on dev (KAN-381)', () => {
  /** One super admin session for the whole file: the backend allows 5 sign-ins per minute. */
  let page: Page;
  let productPath: string;
  let front: { id: string; sizes: Sizes };

  test.beforeAll(async ({ browser }) => {
    page = await (await browser.newContext()).newPage();
    const admin = devEnv.staff();
    await signIn(page, admin.identifier, admin.password);
    await deleteTestRecords(page); // of a run that broke
    await deleteTestPhotos(page);
    await add(page, 'brands', {
      name: BRAND,
      status: 'active',
      price_rule: 'up_to_mrp',
      registered: false
    });
    await add(page, 'tax-classes', { name: TAX, hsn_code: HSN, gst_rate: 5, note: null });
  });
  test.afterAll(async () => {
    await deleteTestRecords(page);
    await deleteTestPhotos(page);
    await page.context().close();
  });

  test('a new product with two pack sizes and two photos', async () => {
    const heavy = await drawPhoto(page, FRONT, {
      width: 4600,
      height: 4600,
      color: 'seagreen',
      noise: true
    });
    // Near the limit of 10 MB: the way through Traefik, the admin web and the bucket must carry it.
    expect(heavy.buffer.length).toBeGreaterThan(8 * MB);
    expect(heavy.buffer.length).toBeLessThan(10 * MB);
    const wide = await drawPhoto(page, BACK, { width: 1600, height: 1000, color: 'steelblue' });

    await page.goto(`${CATALOG}/products/new`);
    await page.getByRole('textbox', { name: 'Name', exact: false }).first().fill(PRODUCT);
    await page.getByLabel('Brand', { exact: false }).first().click();
    await page.getByPlaceholder('Search brands').fill(BRAND);
    await page.getByRole('option', { name: BRAND }).click();
    await page.getByLabel('Category').click();
    await page.getByPlaceholder('Search categories').fill('toned');
    await page.getByRole('option', { name: /Toned milk/ }).click();

    const first = page.getByRole('listitem', { name: 'Pack size 1' });
    await first.getByRole('textbox', { name: 'Size' }).fill('500');
    await first.getByLabel('Unit').selectOption('ml');
    await first.getByLabel('MRP').fill('29');
    await page.getByRole('button', { name: 'Add pack size' }).click();
    const second = page.getByRole('listitem', { name: 'Pack size 2' });
    await second.getByRole('textbox', { name: 'Size' }).fill('1');
    await second.getByLabel('Unit').selectOption('l');
    await second.getByLabel('MRP').fill('56.50');

    await page.getByLabel('Choose images').setInputFiles([heavy, wide]);
    // Only the photo that is not square opens the crop tool.
    await expect(page.getByText(`Crop ${BACK}`)).toBeVisible({ timeout: 60_000 });
    await page.getByRole('button', { name: 'Use this crop' }).click();
    const pictures = page.getByRole('list', { name: 'Images' });
    await expect(pictures.getByRole('button', { name: /^Image \d: / })).toHaveCount(2, {
      timeout: 60_000
    });
    // The small file may be there first.
    const frontPicture = pictures.getByRole('button', { name: `: ${FRONT}` });
    await frontPicture.click();
    let dialog = page.getByRole('dialog');
    const makeMain = dialog.getByRole('button', { name: 'Make main' });
    if (await makeMain.isVisible()) await makeMain.click();
    await dialog.getByLabel('Alt text').fill(`${PRODUCT}, front of the pack`);
    await dialog.getByRole('button', { name: 'Done' }).click();
    await pictures.getByRole('button', { name: `Image 2: ${BACK}` }).click();
    dialog = page.getByRole('dialog');
    await dialog.getByLabel('Show for').selectOption({ label: '1 l' });
    await dialog.getByRole('button', { name: 'Done' }).click();

    await page.getByLabel('Food type').selectOption({ label: 'Veg' });
    await page.getByLabel('Storage').selectOption({ index: 1 });
    await page.getByLabel('Shelf life').fill('3');
    await page.getByLabel('Country of origin').click();
    await page.getByPlaceholder(/Search country/).fill('India');
    await page.getByRole('option', { name: 'India', exact: true }).click();
    await page.getByLabel(/^Tax class/).click();
    await page.getByPlaceholder('Search name or HSN code').fill(HSN);
    await page.getByRole('option', { name: new RegExp(TAX) }).click();
    await page.getByLabel('Name and address').fill('Test Dairy, 1 Test Road, Bengaluru 560001');
    await page.getByLabel('Customer care of the maker').fill('care@example.test');
    await page.getByLabel('Ingredients and allergens').fill('Toned milk. Contains milk.');
    await page.getByLabel('FSSAI licence of the maker').fill('10012345678901');
    await expect(page.getByText('7 of 7')).toBeVisible();

    await page.getByRole('button', { name: 'Create product' }).click();
    await expect(page).toHaveURL(/\/products\/PR-\d+$/);
    productPath = new URL(page.url()).pathname;
    // The backend's own check of everything a product on sale needs.
    await expect(page.getByText('Ready to sell.')).toBeVisible();
    await expect(page.getByRole('cell', { name: '500 ml' })).toBeVisible();
    await expect(page.getByRole('cell', { name: '₹56.50' })).toBeVisible();
    await expect(page.getByText('1 l', { exact: false }).first()).toBeVisible();
  });

  test('the worker makes three square shop sizes', async () => {
    front = await readyPhoto(page, FRONT);
    const back = await readyPhoto(page, BACK);
    for (const { sizes } of [front, back]) {
      expect(await sideOf(page, sizes.thumb)).toEqual([160, 160]);
      expect(await sideOf(page, sizes.card)).toEqual([480, 480]);
    }
    expect(await sideOf(page, front.sizes.full)).toEqual([1200, 1200]);
    // Never bigger than the crop.
    expect(await sideOf(page, back.sizes.full)).toEqual([1000, 1000]);

    // The open page asks again by itself.
    const shown = page.getByRole('button', { name: 'Open image 1' }).getByRole('img');
    await expect(shown).toHaveAttribute('alt', `${PRODUCT}, front of the pack`);
    await expect
      .poll(() => shown.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(480);
  });

  test('pictures come from the CDN and may be kept for a year', async () => {
    const { card } = front.sizes;
    test.skip(
      isSignedLink(card),
      'No CDN yet: CATALOG_MEDIA_URL is empty in qc-gitops envs/dev/qc-backend/values.yaml (docs/product-photos.md)'
    );
    const picture = await fetch(card);
    expect(picture.status).toBe(200);
    expect(picture.headers.get('content-type')).toBe('image/webp');
    expect(picture.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    if (new URL(card).protocol === 'https:') {
      // Only Cloudflare itself has this cache; `wrangler dev` on a laptop has none.
      await expect
        .poll(async () => (await fetch(card)).headers.get('cf-cache-status'), { timeout: 20_000 })
        .toBe('HIT');
    }

    // Only finished shop sizes: no other folder of the bucket, and no way around the cache.
    const cdn = card.slice(0, card.indexOf('/catalog/images/'));
    const { body } = await call(page, 'GET', `/catalog/media/${front.id}`);
    const original = new URL(body.data.original_url as string);
    const key = original.pathname.slice(original.pathname.indexOf('/catalog/originals/'));
    expect(key).toMatch(/^\/catalog\/originals\//);
    expect((await fetch(original)).status, 'staff link to the original').toBe(200);
    for (const closed of [
      `${cdn}${key}`,
      `${cdn}/`,
      `${card}?v=2`,
      original.origin + original.pathname
    ]) {
      expect((await fetch(closed)).ok, closed).toBe(false);
    }
  });

  test('a crop and a new file get new addresses, so no cache shows an old picture', async () => {
    const before = front.sizes;
    let panel = await openPhoto(page, FRONT);
    await expect(panel.getByText('Main image')).toBeVisible();
    await panel.getByRole('button', { name: 'Crop', exact: true }).click();
    const tool = page.getByRole('dialog', { name: `Crop ${FRONT}` });
    await tool.getByRole('slider').press('End');
    await tool.getByRole('button', { name: 'Use this crop' }).click();
    await expect(page.getByText('Crop saved.', { exact: false })).toBeVisible();
    const cropped = await readyPhoto(page, FRONT, before);
    expect(cropped.id).toBe(front.id);
    expect(await sideOf(page, cropped.sizes.full)).toEqual([800, 800]);
    // Pages that customers have open still show the old one.
    expect((await fetch(before.card)).status).toBe(200);

    panel = await openPhoto(page, FRONT);
    const next = await drawPhoto(page, photoName(run, 'new-front'), {
      width: 1300,
      height: 1300,
      color: 'darkorange'
    });
    await panel.getByLabel('Choose the new image').setInputFiles(next);
    await page
      .getByRole('dialog', { name: 'Replace this image?' })
      .getByRole('button', { name: 'Replace image' })
      .click();
    await expect(page.getByText('Image replaced.', { exact: false })).toBeVisible();
    const replaced = await readyPhoto(page, next.name, cropped.sizes);
    expect(replaced.id).toBe(front.id);

    await page.goto(productPath);
    const shown = page.getByRole('button', { name: 'Open image 1' }).getByRole('img');
    const src = (await shown.getAttribute('src'))!;
    // Signed links differ in every answer, the file does not.
    expect(new URL(src).pathname).toBe(new URL(replaced.sizes.card).pathname);
  });

  test('refuses a small photo, knows a file it has, and keeps a picture in use', async () => {
    await page.goto(`${CATALOG}/media`);
    const small = await drawPhoto(page, photoName(run, 'small'), {
      width: 700,
      height: 700,
      color: 'gray'
    });
    // The same drawing as the first test, so the same file.
    const again = await drawPhoto(page, BACK, { width: 1600, height: 1000, color: 'steelblue' });
    await page.getByLabel('Choose images').setInputFiles([small, again]);
    const uploads = page.getByRole('region', { name: 'Uploads' });
    await expect(uploads.getByText('Only 700 x 700 px.', { exact: false })).toBeVisible();
    await expect(uploads.getByText('Already in the library')).toBeVisible();

    const refused = await call(page, 'DELETE', `/catalog/media/${front.id}`);
    expect(refused).toMatchObject({ status: 409, body: { code: 'IMAGE_IN_USE' } });
  });

  test('deletes the product, then its photos', async () => {
    await page.goto(productPath);
    await page.getByRole('button', { name: `Actions for ${PRODUCT}` }).click();
    await page.getByRole('menuitem', { name: 'Delete', exact: false }).click();
    await page
      .getByRole('dialog', { name: `Delete ${PRODUCT}?` })
      .getByRole('button', { name: 'Delete product' })
      .click();
    await expect(page).toHaveURL(/\/catalog\/products$/);

    const panel = await openPhoto(page, BACK);
    await expect(panel.getByText('Nothing. Add it in a product form, or delete it.')).toBeVisible();
    await panel.getByRole('button', { name: 'Delete', exact: true }).click();
    await page
      .getByRole('dialog', { name: `Delete ${BACK}?` })
      .getByRole('button', { name: 'Delete image' })
      .click();
    await expect(panel).toBeHidden();
    await expect(page.getByText('No images match')).toBeVisible();
  });
});
