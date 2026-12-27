import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { paged } from '@/features/catalog-masters/test-utils';
import { product, sampleProducts } from '@/features/products/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { allRequestAbilities, productRequest, requestMatch, requestViewOnly } from '../test-utils';
import type { ProductRequest } from '../types';
import { RequestReview } from './request-review';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const PATH = '/catalog/product-requests';
const backend = (request: ProductRequest | null, more: Parameters<typeof fakeBackend>[0] = {}) =>
  fakeBackend({
    ...(request && { [`GET ${PATH}/NP-000214`]: { body: { data: request } } }),
    'GET /catalog/products/p-milk': { body: { data: product() } },
    'GET /catalog/products': { body: paged(sampleProducts) },
    ...more
  });
const show = (abilities = allRequestAbilities) =>
  renderWithQuery(
    <NuqsTestingAdapter hasMemory>
      <RequestReview id='NP-000214' abilities={abilities} />
    </NuqsTestingAdapter>
  );
/** Menus of the design system open async, outside of the dialog. */
async function pick(box: HTMLElement, option: string | RegExp) {
  await userEvent.click(box);
  await userEvent.click(await screen.findByRole('option', { name: option }));
}
const click = async (name: string | RegExp) =>
  userEvent.click(await screen.findByRole('button', { name }));
const problem = (code: string, more = {}) => ({
  status: 409,
  body: { status: 409, code, detail: 'Refused.', ...more }
});

describe('RequestReview (CAT-W3.2)', () => {
  beforeAll(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => vi.clearAllMocks());

  it('compares with the best match and links to "Approve as new"', async () => {
    backend(productRequest());
    show();
    const table = within(await screen.findByRole('table', { name: 'Compare' }));
    expect(table.getByRole('link', { name: 'Amul Toned Milk' })).toBeInTheDocument();
    const life = within(table.getByRole('row', { name: /Shelf life/ }));
    expect(life.getByText('2 days')).toBeInTheDocument();
    expect(life.getByText('3 days')).toBeInTheDocument();
    expect(life.getByText('Different')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Approve as new' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/approvals/NP-000214/approve'
    );
    expect(screen.getByText(/We sell about 60 a day/)).toBeInTheDocument();
  });

  it('a barcode we have can only be added to the existing product', async () => {
    backend(
      productRequest({ match: 'same_barcode', matches: [requestMatch({ match: 'same_barcode' })] })
    );
    show();
    await screen.findByRole('table', { name: 'Compare' });
    expect(screen.queryByRole('link', { name: 'Approve as new' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve as new' })).toBeDisabled();
    expect(screen.getByText(/already used, so it can't be a new product/)).toBeInTheDocument();
  });

  it('adds the vendor to the product: every size needs an answer first', async () => {
    const done = productRequest({
      status: 'approved',
      decision: 'added_to_existing',
      decided_by: 'Ravi Kumar',
      decided_at: '2026-12-27T06:00:00+00:00',
      matches: [],
      product: { id: 'p-milk', number: 'PR-000482', name: 'Amul Toned Milk' }
    });
    const sent = backend(productRequest(), {
      [`POST ${PATH}/r-milk/merge`]: { body: { data: done } }
    });
    show();
    await screen.findByRole('table', { name: 'Compare' });
    await click('Add to existing product');
    const dialog = within(await screen.findByRole('dialog'));
    const [half, small] = dialog.getAllByRole('combobox');
    expect(half).toHaveTextContent('Same as 500 ml');
    await userEvent.click(dialog.getByRole('button', { name: 'Add to this product' }));
    expect(await dialog.findByText('Pick the same size, or Add as a new size')).toBeInTheDocument();
    expect(sent.some(({ method }) => method === 'POST')).toBe(false);
    await pick(small!, 'Add as a new size');
    await userEvent.click(dialog.getByRole('button', { name: 'Add to this product' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.find(({ method }) => method === 'POST')!.body).toEqual({
      product_id: 'p-milk',
      sizes: [
        { request_size_id: 's-500', pack_size_id: 'ps-500' },
        { request_size_id: 's-200', pack_size_id: null }
      ],
      add_photos: false
    });
    expect(await screen.findAllByText('Added to existing')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
  });

  it('a size the backend refused keeps its message until another one is picked', async () => {
    const message = 'Barcode 8901262010016 is already on Amul Gold Milk.';
    const sent = backend(productRequest(), {
      [`POST ${PATH}/r-milk/merge`]: {
        status: 400,
        body: {
          status: 400,
          code: 'VALIDATION_ERROR',
          detail: 'Check the fields.',
          errors: [{ field: 'sizes.1.barcode', message }]
        }
      }
    });
    show();
    await screen.findByRole('table', { name: 'Compare' });
    await click('Add to existing product');
    const dialog = within(await screen.findByRole('dialog'));
    const small = dialog.getAllByRole('combobox')[1]!;
    await pick(small, 'Add as a new size');
    const send = dialog.getByRole('button', { name: 'Add to this product' });
    await userEvent.click(send);
    expect(await dialog.findByText(message)).toBeInTheDocument();
    // Leaving the field, as a click anywhere else does.
    small.focus();
    await userEvent.tab();
    expect(dialog.getByText(message)).toBeInTheDocument();
    // The same answer can be sent again.
    await userEvent.click(send);
    await waitFor(() => expect(sent.filter(({ method }) => method === 'POST')).toHaveLength(2));
    await pick(small, /^Same as 500 ml/);
    expect(dialog.queryByText(message)).not.toBeInTheDocument();
  });

  it('rejects with a reason, and Other needs a message', async () => {
    const rejected = productRequest({
      status: 'rejected',
      reject_reason: 'other',
      message: 'Call us',
      matches: []
    });
    const sent = backend(productRequest(), {
      [`POST ${PATH}/r-milk/reject`]: { body: { data: rejected } }
    });
    show();
    await click('Reject');
    const dialog = within(await screen.findByRole('dialog'));
    await pick(dialog.getByRole('combobox', { name: /^Reason/ }), 'Other');
    await userEvent.click(dialog.getByRole('button', { name: 'Reject request' }));
    expect(await dialog.findByText('Tell the vendor what is wrong')).toBeInTheDocument();
    await userEvent.type(dialog.getByLabelText(/^Message to vendor/), 'Call us');
    await userEvent.click(dialog.getByRole('button', { name: 'Reject request' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent.find(({ method }) => method === 'POST')!.body).toEqual({
      reason: 'other',
      message: 'Call us'
    });
  });

  it('when a colleague was first, nothing can be done before a reload', async () => {
    backend(productRequest(), {
      [`POST ${PATH}/r-milk/reject`]: problem('PRODUCT_REQUEST_ALREADY_DECIDED', {
        decided_by: 'Ravi Kumar'
      })
    });
    show();
    await click('Reject');
    const dialog = within(await screen.findByRole('dialog'));
    await pick(dialog.getByRole('combobox', { name: /^Reason/ }), 'Details missing or wrong');
    await userEvent.click(dialog.getByRole('button', { name: 'Reject request' }));
    expect(await screen.findByText('Ravi Kumar already decided this request.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeEnabled();
  });

  it('finds another product by hand; a draft is only for comparing', async () => {
    backend(productRequest({ match: 'none', matches: [] }), {
      'GET /catalog/products/p-dolo': {
        body: { data: product({ id: 'p-dolo', name: 'Paracetamol 500 mg', status: 'draft' }) }
      }
    });
    show();
    expect(await screen.findByRole('table', { name: 'What the vendor sent' })).toBeInTheDocument();
    await click('Search catalog');
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(await dialog.findByRole('button', { name: /Paracetamol/ }));
    await userEvent.click(dialog.getByRole('button', { name: 'Compare' }));
    expect(await screen.findByRole('table', { name: 'Compare' })).toBeInTheDocument();
    expect(screen.getByText(/^Only for comparing: Paracetamol 500 mg is a draft/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Add to existing product' })).toBeNull();
  });

  it('who may only look sees no buttons', async () => {
    backend(productRequest());
    show(requestViewOnly);
    await screen.findByRole('table', { name: 'Compare' });
    expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument();
    expect(screen.queryByText('Approve as new')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Search catalog' })).not.toBeInTheDocument();
  });

  it('says when the request does not exist', async () => {
    backend(null);
    show();
    expect(await screen.findByText('Request not found')).toBeInTheDocument();
  });
});
