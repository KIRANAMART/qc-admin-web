import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  brand,
  categoryList,
  paged,
  sampleBrands,
  taxClassList
} from '@/features/catalog-masters/test-utils';
import { imageDetail, mediaImage, mediaPage } from '@/features/media/test-utils';
import { fakeXhr } from '@/features/media/fake-xhr';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { allProductAbilities, formAttributes, formCategories, product } from '../test-utils';
import { ProductFormPage } from './product-form-page';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

type Routes = Parameters<typeof fakeBackend>[0];
const GET = 'GET /catalog/products/PR-000482';
const PATCH = 'PATCH /catalog/products/p-milk';
const POST = 'POST /catalog/products';

const backend = (routes: Routes = {}) =>
  fakeBackend({
    'GET /catalog/categories': { body: categoryList(formCategories) },
    'GET /catalog/attributes': { body: { data: formAttributes } },
    'GET /catalog/brands': { body: paged(sampleBrands) },
    'GET /catalog/tax-classes': { body: taxClassList() },
    'GET /catalog/media': { body: mediaPage() },
    [GET]: { body: { data: product() } },
    ...routes
  });
const showNew = async () => {
  renderWithQuery(<ProductFormPage mode={{ kind: 'new' }} abilities={allProductAbilities} />);
  await screen.findByRole('form', { name: 'Add product' });
};
const showEdit = async (startAt: string | null = null) => {
  renderWithQuery(
    <ProductFormPage
      mode={{ kind: 'edit', id: 'PR-000482', startAt }}
      abilities={allProductAbilities}
    />
  );
  await screen.findByRole('form', { name: 'Edit Amul Toned Milk' });
};
async function pick(field: RegExp, option: RegExp) {
  await userEvent.click(screen.getByLabelText(field));
  await userEvent.click(await screen.findByRole('option', { name: option }));
}
const row = (n: number) => within(screen.getByRole('listitem', { name: `Pack size ${n}` }));
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const writes = (sent: ReturnType<typeof backend>) => sent.filter(({ method }) => method !== 'GET');

describe('ProductForm (CAT-W2.2)', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    Element.prototype.scrollIntoView = vi.fn();
    URL.createObjectURL = vi.fn(() => 'blob:photo');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    router.push.mockClear();
  });

  it('saves a draft with only a name and a category; the empty row is not sent', async () => {
    const sent = backend({ [POST]: { status: 201, body: { data: product({ status: 'draft' }) } } });
    await showNew();
    await press('Create product');
    expect(await screen.findByText('Enter 2 to 120 letters')).toBeInTheDocument();
    expect(writes(sent)).toHaveLength(0);
    await userEvent.type(screen.getByLabelText(/^Name \*|^Name$/), 'Amul Toned Milk');
    await pick(/^Category/, /Toned milk/);
    // Food asks for more.
    expect(screen.getByLabelText(/^Food type/)).toBeInTheDocument();
    await press('Create product');
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith('/dashboard/catalog/products/PR-000482')
    );
    expect(writes(sent)[0]!.body).toMatchObject({
      name: 'Amul Toned Milk',
      category_id: 'toned',
      status: 'draft',
      brand_id: null,
      unbranded: false,
      pack_sizes: [],
      images: []
    });
  }, 15_000);

  it('adds and removes rows, and checks SKU, barcode and same sizes', async () => {
    const sent = backend();
    await showNew();
    await userEvent.type(screen.getByLabelText(/^Name \*|^Name$/), 'Amul Toned Milk');
    await pick(/^Category/, /Toned milk/);
    await userEvent.type(row(1).getByLabelText(/^Size/), '500');
    await userEvent.selectOptions(row(1).getByLabelText('Unit'), 'ml');
    await userEvent.type(row(1).getByLabelText('SKU'), 'km_1');
    await userEvent.type(row(1).getByLabelText('Barcode'), '8901262010017');
    await press('Add pack size');
    // The unit of the row above is taken over.
    expect(row(2).getByLabelText('Unit')).toHaveValue('ml');
    await userEvent.type(row(2).getByLabelText(/^Size/), '0.5');
    await userEvent.selectOptions(row(2).getByLabelText('Unit'), 'l');
    await press('Create product');
    expect(await row(1).findByText('3 to 32: A-Z, 0-9 and hyphens')).toBeInTheDocument();
    expect(row(1).getByText('Check the number, the last digit does not fit')).toBeInTheDocument();
    expect(row(2).getByText('Same as 500 ml')).toBeInTheDocument();
    expect(writes(sent)).toHaveLength(0);
    await userEvent.click(row(2).getAllByRole('button', { name: 'Remove pack size 2' })[0]!);
    expect(screen.queryByRole('listitem', { name: 'Pack size 2' })).not.toBeInTheDocument();
    // The last one stays.
    expect(row(1).getByRole('button', { name: 'Remove pack size 1' })).toBeDisabled();
  }, 20_000);

  it('Active with gaps says what is missing; the checklist jumps, or it is saved as a draft', async () => {
    const sent = backend({ [POST]: { status: 201, body: { data: product({ status: 'draft' }) } } });
    await showNew();
    await userEvent.type(screen.getByLabelText(/^Name \*|^Name$/), 'Onion');
    await pick(/^Category/, /Curd/);
    await userEvent.click(screen.getByRole('radio', { name: 'Active' }));
    await press('Create product');
    expect(await screen.findByText(/things are missing before customers can buy/)).toBeVisible();
    expect(screen.getByText('Add at least one image')).toBeInTheDocument();
    expect(writes(sent)).toHaveLength(0);
    await press('Tax class');
    await waitFor(() => expect(screen.getByLabelText(/^Tax class/)).toHaveFocus());
    await press('save it as a draft');
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toMatchObject({ status: 'draft' });
  }, 15_000);

  it('loose items have a highest price, and no barcode or label', async () => {
    backend();
    await showNew();
    await userEvent.click(screen.getByRole('radio', { name: 'Loose' }));
    expect(row(1).getByLabelText(/^Highest price/)).toBeInTheDocument();
    expect(row(1).queryByLabelText('Barcode')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Label details' })).not.toBeInTheDocument();
  });

  it('a medicine needs the tick and is never loose', async () => {
    backend();
    await showNew();
    await userEvent.click(screen.getByRole('radio', { name: 'Loose' }));
    await pick(/^Category/, /Fever and pain/);
    expect(screen.getByRole('checkbox', { name: 'No prescription needed' })).not.toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Loose' })).not.toBeInTheDocument();
    expect(row(1).getByLabelText('Barcode')).toBeInTheDocument();
  });

  it('edit sends every field with the version; saved SKUs are locked', async () => {
    const sent = backend({ [PATCH]: { body: { data: product({ version: 8 }) } } });
    await showEdit();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    expect(row(1).getByLabelText('SKU')).toBeDisabled();
    expect(row(1).getByRole('button', { name: 'Remove pack size 1' })).toBeDisabled();
    await userEvent.clear(row(1).getByLabelText(/^MRP/));
    await userEvent.type(row(1).getByLabelText(/^MRP/), '29.50');
    await userEvent.selectOptions(row(2).getByLabelText('Status'), 'hidden');
    await press('Save changes');
    await waitFor(() => expect(router.push).toHaveBeenCalled());
    expect(writes(sent)[0]!.body).toMatchObject({
      version: 7,
      brand_id: 'amul',
      pack_sizes: [
        { id: 'ps-500', mrp_paise: 2950, status: 'active' },
        { id: 'ps-1000', status: 'hidden' }
      ],
      images: [
        { image_id: 'front', pack_size_index: null },
        { image_id: 'carton', pack_size_index: 1 }
      ]
    });
  });

  it('asks before it hides a product that is on sale', async () => {
    const sent = backend({ [PATCH]: { body: { data: product({ status: 'hidden' }) } } });
    await showEdit();
    await userEvent.click(screen.getByRole('radio', { name: 'Hidden' }));
    await press('Save changes');
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Hide Amul Toned Milk?');
    expect(writes(sent)).toHaveLength(0);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Hide product' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
  });

  it('shows what the backend refuses next to the right field, and can be saved again', async () => {
    let answers = 0;
    const sent = backend({
      [PATCH]: () =>
        answers++ === 0
          ? {
              status: 400,
              body: {
                status: 400,
                code: 'VALIDATION_FAILED',
                errors: [
                  { field: 'pack_sizes.1.barcode', message: 'Used by Britannia Marie, 250 g' }
                ],
                duplicates: [
                  {
                    field: 'pack_sizes.1.barcode',
                    product_id: 'p-9',
                    number: 'PR-000009',
                    name: 'Britannia Marie'
                  }
                ]
              }
            }
          : { body: { data: product() } }
    });
    await showEdit();
    await userEvent.type(screen.getByLabelText(/^Description/), ' Fresh.');
    await press('Save changes');
    expect(await row(2).findByText('Used by Britannia Marie, 250 g')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Britannia Marie' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/products/PR-000009'
    );
    // The backend decides again: the old message must not block the next try.
    await press('Save changes');
    await waitFor(() => expect(writes(sent)).toHaveLength(2));
    await waitFor(() => expect(router.push).toHaveBeenCalled());
  });

  it('someone else saved first: nothing can be saved until a reload', async () => {
    let version = 7;
    backend({
      [GET]: () => ({ body: { data: product({ version, name: 'Amul Toned Milk' }) } }),
      [PATCH]: {
        status: 409,
        body: { status: 409, code: 'PRODUCT_VERSION_CONFLICT', changed_by: 'Sana Qureshi' }
      }
    });
    await showEdit();
    await userEvent.type(screen.getByLabelText(/^Description/), '!');
    await press('Save changes');
    expect(await screen.findByText(/Sana Qureshi updated this product/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    version = 8;
    await press('Reload');
    await waitFor(() => expect(screen.queryByText(/Sana Qureshi updated/)).not.toBeInTheDocument());
    expect(screen.getByLabelText(/^Description/)).toHaveValue(product().description);
  });

  it('asks before unsaved changes are lost', async () => {
    backend();
    await showEdit();
    await press('Cancel');
    expect(router.push).toHaveBeenCalledWith('/dashboard/catalog/products/PR-000482');
    router.push.mockClear();
    await userEvent.type(screen.getByLabelText(/^Description/), '!');
    await press('Cancel');
    expect(await screen.findByText('Leave without saving?')).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    await press('Leave');
    expect(router.push).toHaveBeenCalledWith('/dashboard/catalog/products/PR-000482');
  });

  it('uploads an image, offers to crop it and saves it for one pack size', async () => {
    const wide = mediaImage({ id: 'up1', file_name: 'side.png', width: 1600, height: 900 });
    const xhr = fakeXhr();
    const sent = backend({
      [PATCH]: { body: { data: product() } },
      'GET /catalog/media/up1': { body: { data: imageDetail({ ...wide, used_by: [] }) } }
    });
    await showEdit();
    await userEvent.upload(
      screen.getByLabelText('Choose images'),
      new File(['x'], 'side.png', { type: 'image/png' })
    );
    expect(await screen.findByRole('progressbar', { name: 'Uploading side.png' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    xhr.answer(201, { data: wide });
    expect(await screen.findByText('Crop side.png')).toBeInTheDocument();
    await press('Skip');
    await userEvent.click(await screen.findByRole('button', { name: 'Image 3: side.png' }));
    await userEvent.selectOptions(await screen.findByLabelText('Show for'), '500 ml');
    await press('Make main');
    expect(await screen.findByText('Image 1 of 3')).toBeInTheDocument();
    await press('Done');
    await press('Save changes');
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect((writes(sent)[0]!.body as { images: unknown[] }).images[0]).toMatchObject({
      image_id: 'up1',
      pack_size_index: 0
    });
  }, 15_000);

  it('takes images from the library, but not twice or too small ones', async () => {
    backend();
    await showEdit();
    await press('From library');
    const dialog = within(await screen.findByRole('dialog'));
    const box = (name: string) => dialog.findByRole('checkbox', { name });
    expect(await box('amul-toned-1l.jpg')).toHaveAttribute('aria-disabled', 'true');
    expect(await box('small-logo.png')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(await box('butter-old.jpg'));
    await userEvent.click(dialog.getByRole('button', { name: 'Add 1 image' }));
    expect(await screen.findByRole('button', { name: 'Image 3: butter-old.jpg' })).toBeVisible();
  });

  it('adds a brand in a side panel and picks it, without saving the product', async () => {
    const sent = backend({
      'POST /catalog/brands': {
        status: 201,
        body: { data: brand({ id: 'happy', name: 'Happy Farms' }) }
      }
    });
    await showEdit();
    await userEvent.click(screen.getByLabelText(/^Brand/));
    await press('Add brand');
    const panel = within(await screen.findByRole('dialog', { name: 'Add brand' }));
    await userEvent.type(panel.getByLabelText(/^Name/), 'Happy Farms');
    await userEvent.click(panel.getByRole('button', { name: 'Create brand' }));
    await waitFor(() => expect(screen.getByLabelText(/^Brand/)).toHaveTextContent('Happy Farms'));
    expect(writes(sent).map(({ path }) => path)).toEqual(['/catalog/brands']);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('opens at the field a link asks for', async () => {
    backend();
    await showEdit('pack_sizes.1.mrp_paise');
    await waitFor(() => expect(row(2).getByLabelText(/^MRP/)).toHaveFocus());
  });

  it('a copy is a new draft without codes; not found and load error', async () => {
    const sent = backend({ [POST]: { status: 201, body: { data: product() } } });
    const copy = renderWithQuery(
      <ProductFormPage mode={{ kind: 'copy', id: 'PR-000482' }} abilities={allProductAbilities} />
    );
    await screen.findByRole('form', { name: 'Add product' });
    expect(row(1).getByLabelText('SKU')).toHaveValue('');
    await userEvent.type(screen.getByLabelText(/^Name \*|^Name$/), ' Lite');
    await press('Create product');
    await waitFor(() => expect(writes(sent)).toHaveLength(1));
    expect(writes(sent)[0]!.body).toMatchObject({ name: 'Amul Toned Milk Lite', status: 'draft' });
    copy.unmount();
    backend({ [GET]: { status: 404, body: { status: 404 } } });
    const missing = renderWithQuery(
      <ProductFormPage
        mode={{ kind: 'edit', id: 'PR-000482', startAt: null }}
        abilities={allProductAbilities}
      />
    );
    expect(await screen.findByText('Product not found')).toBeInTheDocument();
    missing.unmount();
    backend({ 'GET /catalog/attributes': { status: 500, body: { status: 500 } } });
    renderWithQuery(<ProductFormPage mode={{ kind: 'new' }} abilities={allProductAbilities} />);
    expect(await screen.findByText(/Couldn't load the form/)).toBeInTheDocument();
  });
});
