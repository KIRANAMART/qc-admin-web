import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { brand, image, paged } from '../../test-utils';
import { BrandEdit } from './brand-edit';
import { BrandForm } from './brand-form';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

describe('BrandForm (CAT-W1.2)', () => {
  beforeEach(() => {
    // jsdom has no object URLs.
    URL.createObjectURL = vi.fn(() => 'blob:logo');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    router.push.mockClear();
  });

  it('adds a brand with a discount limit', async () => {
    const sent = fakeBackend({
      'POST /catalog/brands': { status: 201, body: { data: brand({ name: 'KiranaMart Select' }) } }
    });
    renderWithQuery(<BrandForm canEdit />);
    await userEvent.type(screen.getByLabelText(/^Name/), 'KiranaMart Select');
    expect(screen.queryByLabelText(/^Highest discount/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Discount up to a limit' }));
    await userEvent.type(screen.getByLabelText(/^Highest discount/), '140');
    await userEvent.click(screen.getByRole('button', { name: 'Create brand' }));
    expect(await screen.findByText('Enter a whole number, 1 to 90')).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await userEvent.clear(screen.getByLabelText(/^Highest discount/));
    await userEvent.type(screen.getByLabelText(/^Highest discount/), '10');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Registered brand' }));
    await userEvent.click(screen.getByRole('button', { name: 'Create brand' }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/dashboard/catalog/brands'));
    expect(sent[0]!.body).toEqual({
      name: 'KiranaMart Select',
      price_rule: 'max_discount',
      max_discount_percent: 10,
      registered: true,
      status: 'active',
      image_id: null
    });
  });

  it('uploads a logo at once and saves its id; a wrong file is refused here', async () => {
    const sent = fakeBackend({
      'POST /api/catalog/images': { body: { data: image({ id: 'logo7', status: 'processing' }) } },
      'POST /catalog/brands': { status: 201, body: { data: brand() } }
    });
    // The upload goes to our own route with a relative address.
    const backend = globalThis.fetch;
    vi.stubGlobal('fetch', (input: Request | string, init?: RequestInit) =>
      typeof input === 'string'
        ? Promise.resolve(Response.json({ data: image({ id: 'logo7', status: 'processing' }) }))
        : backend(input, init)
    );
    renderWithQuery(<BrandForm canEdit />);
    await userEvent.type(screen.getByLabelText(/^Name/), 'Amul');
    const input = screen.getByLabelText('Choose logo');
    const file = (name: string, type: string) => new File(['x'], name, { type });
    await userEvent.upload(input, file('a.pdf', 'application/pdf'), { applyAccept: false });
    expect(screen.getByText("This file can't be used. Use JPG, PNG or WebP.")).toBeInTheDocument();
    await userEvent.upload(input, file('a.png', 'image/png'));
    expect(await screen.findByRole('img', { name: 'Logo preview' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create brand' }));
    await waitFor(() => expect(sent[0]?.body).toMatchObject({ image_id: 'logo7' }));
  });

  it('a taken name links to the brand that has it', async () => {
    fakeBackend({
      'POST /catalog/brands': {
        status: 400,
        body: {
          status: 400,
          code: 'VALIDATION_FAILED',
          errors: [{ field: 'name', message: 'Britannia is already in the list.' }]
        }
      },
      'GET /catalog/brands': { body: paged([brand()]) }
    });
    renderWithQuery(<BrandForm canEdit />);
    await userEvent.type(screen.getByLabelText(/^Name/), 'brit annia');
    await userEvent.click(screen.getByRole('button', { name: 'Create brand' }));
    expect(await screen.findByRole('link', { name: 'Open Britannia' })).toHaveAttribute(
      'href',
      '/dashboard/catalog/brands/britannia/edit'
    );
    expect(screen.getByLabelText(/^Name/)).toBeInvalid();
  });

  it('edit: a stricter rule asks first, a softer one does not', async () => {
    const sent = fakeBackend({
      'GET /catalog/brands/b1': {
        body: { data: brand({ id: 'b1', price_rule: 'max_discount', max_discount_percent: 10 }) }
      },
      'PATCH /catalog/brands/b1': { body: { data: brand({ id: 'b1' }) } }
    });
    const { unmount } = renderWithQuery(<BrandEdit id='b1' canViewHistory />);
    expect(await screen.findByLabelText(/^Highest discount/)).toHaveValue(10);
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    await userEvent.click(screen.getByRole('radio', { name: 'MRP only' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Sell Britannia at MRP only?')).toBeInTheDocument();
    expect(sent.some(({ method }) => method === 'PATCH')).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Save rule' }));
    await waitFor(() => expect(router.push).toHaveBeenCalledTimes(1));
    unmount();
    renderWithQuery(<BrandEdit id='b1' canViewHistory />);
    await userEvent.click(await screen.findByRole('radio', { name: 'Up to MRP' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(router.push).toHaveBeenCalledTimes(2));
  });
});
