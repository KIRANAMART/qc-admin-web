import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  brand,
  categoryList,
  paged,
  sampleBrands,
  sampleTaxClasses,
  taxClassList
} from '@/features/catalog-masters/test-utils';
import { formAttributes, formCategories, product } from '@/features/products/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { productRequest, requestListItem, requestPage } from '../test-utils';
import type { ProductRequest } from '../types';
import { ApprovePage } from './approve-page';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams()
}));

const PATH = '/catalog/product-requests';
const APPROVE = `POST ${PATH}/r-milk/approve`;
/** Everything that Active needs is there, except the tax class: a vendor doesn't know it. */
const complete = (overrides: Partial<ProductRequest> = {}) =>
  productRequest({
    attributes: product().attributes.map((one) => ({ ...one, value: String(one.value) })),
    ...overrides
  });
const backend = (request: ProductRequest, more: Parameters<typeof fakeBackend>[0] = {}) =>
  fakeBackend({
    [`GET ${PATH}/NP-000214`]: { body: { data: request } },
    [`GET ${PATH}`]: { body: requestPage([requestListItem({ number: 'NP-000215' })]) },
    'GET /catalog/categories': { body: categoryList(formCategories) },
    'GET /catalog/attributes': { body: { data: formAttributes } },
    'GET /catalog/brands': { body: paged(sampleBrands) },
    'GET /catalog/tax-classes': { body: taxClassList(sampleTaxClasses) },
    ...more
  });
const show = () =>
  renderWithQuery(
    <NuqsTestingAdapter hasMemory>
      <ApprovePage id='NP-000214' abilities={{ canCreateBrand: true, canCreateTax: true }} />
    </NuqsTestingAdapter>
  );
const approve = async () =>
  userEvent.click(await screen.findByRole('button', { name: 'Approve and create product' }));
async function pickTax() {
  await userEvent.click(screen.getByLabelText(/^Tax class/));
  await userEvent.click(await screen.findByRole('option', { name: /Bread/ }));
}

describe('ApprovePage (CAT-W3.3)', () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn() as never;
  });
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
  });
  afterEach(() => router.push.mockClear());

  it('is filled in, asks for what is missing, sends it and opens the next request', async () => {
    const sent = backend(complete(), {
      [APPROVE]: { body: { data: complete({ status: 'approved', decision: 'new_product' }) } }
    });
    show();
    expect(await screen.findByDisplayValue('Amul Toned Milk Pouch')).toBeInTheDocument();
    // No choice of a status here.
    expect(screen.queryByRole('radio', { name: 'Draft' })).not.toBeInTheDocument();
    await approve();
    expect(await screen.findByText(/missing before/)).toBeInTheDocument();
    expect(sent.some(({ method }) => method === 'POST')).toBe(false);
    await pickTax();
    await approve();
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith('/dashboard/catalog/approvals/NP-000215')
    );
    const { body } = sent.find(({ method }) => method === 'POST')!;
    expect(body).toMatchObject({
      name: 'Amul Toned Milk Pouch',
      brand_id: 'amul',
      tax_class_id: 'bread',
      pack_sizes: [
        { request_size_id: 's-500', mrp_paise: 2900 },
        { request_size_id: 's-200', mrp_paise: 1200 }
      ],
      images: [{ image_id: 'ph-1' }, { image_id: 'ph-2' }]
    });
    expect(body).not.toHaveProperty('status');
  }, 20_000);

  it('a brand we do not have is added from here with its name filled in', async () => {
    const nilgiri = brand({ id: 'nilgiri', name: 'Nilgiri Kitchen' });
    const sent = backend(complete({ brand: null, brand_name: 'Nilgiri Kitchen' }), {
      'POST /catalog/brands': { status: 201, body: { data: nilgiri } }
    });
    show();
    await userEvent.click(await screen.findByRole('button', { name: /Add .?Nilgiri Kitchen/ }));
    const panel = within(await screen.findByRole('dialog'));
    expect(panel.getByLabelText(/^Name/)).toHaveValue('Nilgiri Kitchen');
    await userEvent.click(panel.getByRole('button', { name: /^(Add|Create)/ }));
    await waitFor(() => expect(sent.some(({ method }) => method === 'POST')).toBe(true));
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: /^Brand/ })).toHaveTextContent('Nilgiri Kitchen')
    );
  }, 15_000);

  it('what the backend refused stays on the field until the value changes', async () => {
    const message = 'This name is not allowed.';
    backend(complete(), {
      [APPROVE]: {
        status: 400,
        body: {
          status: 400,
          code: 'VALIDATION_ERROR',
          detail: 'Check the fields.',
          errors: [{ field: 'name', message }]
        }
      }
    });
    show();
    const name = await screen.findByDisplayValue('Amul Toned Milk Pouch');
    await pickTax();
    await approve();
    expect(await screen.findByText(message)).toBeInTheDocument();
    await userEvent.click(name);
    await userEvent.tab();
    expect(screen.getByText(message)).toBeInTheDocument();
    await userEvent.type(name, ' 2');
    expect(screen.queryByText(message)).not.toBeInTheDocument();
  }, 15_000);

  it('stops when the request was withdrawn in the meantime', async () => {
    backend(complete(), {
      [APPROVE]: {
        status: 409,
        body: { status: 409, code: 'PRODUCT_REQUEST_WITHDRAWN', detail: 'Withdrawn.' }
      }
    });
    show();
    await screen.findByDisplayValue('Amul Toned Milk Pouch');
    await pickTax();
    await approve();
    expect(await screen.findByText('The vendor withdrew this request.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve and create product' })).toBeDisabled();
    expect(router.push).not.toHaveBeenCalled();
  }, 15_000);

  it('has no form for a decided request', async () => {
    backend(complete({ status: 'rejected', reject_reason: 'details_wrong' }));
    show();
    await waitFor(() => expect(screen.getAllByRole('link').length).toBeGreaterThan(0));
    expect(screen.queryByRole('button', { name: /Approve/ })).not.toBeInTheDocument();
  });
});
