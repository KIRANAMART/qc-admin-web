import { describe, expect, it } from 'vitest';
import { product } from '@/features/products/test-utils';
import { ApiError } from '@/lib/api/api-error';
import { compareRows, matchSize, mergeProblem, sameSizes } from './lib/compare';
import { requestAbilities } from './lib/permissions';
import { outdatedText } from './lib/problems';
import { requestToInput } from './lib/request-to-input';
import { mergeDefaults, mergeRequestSchema, NEW_SIZE, toMergeBody } from './schemas/merge-request';
import { rejectRequestSchema, toRejectBody } from './schemas/reject-request';
import { productRequest } from './test-utils';

const request = productRequest();
const milk = product();

describe('compareRows', () => {
  const rows = compareRows(request, milk);
  const row = (label: string) => rows.find((one) => one.label === label);
  it('marks what is different, not capital letters or a full stop', () => {
    expect(row('Name')).toMatchObject({ same: false });
    expect(row('Brand')).toMatchObject({ sent: 'Amul', saved: 'Amul', same: true });
    expect(row('Shelf life')).toMatchObject({ sent: '2 days', saved: '3 days', same: false });
    expect(row('Maker')?.same).toBe(true);
    const shouting = productRequest({ name: 'AMUL  toned milk.' });
    expect(compareRows(shouting, milk)[0]?.same).toBe(true);
  });
  it('also shows what only the catalog has', () => {
    expect(row('Storage')).toMatchObject({ sent: '-', saved: 'Chilled', same: false });
  });
  it('has nothing to compare without a product', () => {
    expect(compareRows(request, null).every(({ saved }) => saved === null)).toBe(true);
  });
});

describe('sizes', () => {
  it('finds the same size by barcode first, then by size, also in another unit', () => {
    const [half] = request.sizes;
    expect(matchSize(half!, milk)).toEqual({ packSizeId: 'ps-500', same: 'size' });
    expect(matchSize({ ...half!, size: 1000 }, milk)).toEqual({
      packSizeId: 'ps-1000',
      same: 'size'
    });
    expect(matchSize({ ...half!, barcode: '8901262010023' }, milk)).toEqual({
      packSizeId: 'ps-1000',
      same: 'barcode'
    });
    expect(matchSize(request.sizes[1]!, milk)).toBeNull();
  });
  it('another MRP is a difference', () => {
    const sizes = [{ ...request.sizes[0]!, mrp_paise: 2800 }];
    expect(sameSizes(productRequest({ sizes }), milk)).toBe(true);
    expect(sameSizes(request, milk)).toBe(false);
  });
  it('a vendor can only be added to an active product that is sold the same way', () => {
    expect(mergeProblem(request, milk)).toBeNull();
    expect(mergeProblem(request, product({ status: 'draft' }))).toMatch(/is a draft/);
    expect(mergeProblem(request, product({ sold_as: 'loose' }))).toMatch(/sold loose/);
  });
});

describe('merge request', () => {
  it('fills in the size that is there and leaves the other open', () => {
    const input = mergeDefaults(request, milk);
    expect(input.choices.map(({ packSize }) => packSize)).toEqual(['ps-500', '']);
    expect(mergeRequestSchema.safeParse(input).success).toBe(false);
  });
  it('refuses the same catalog size twice, but takes two new ones', () => {
    const choices = (packSize: string) =>
      request.sizes.map(({ id }) => ({ requestSizeId: id, packSize }));
    const parse = (packSize: string) =>
      mergeRequestSchema.safeParse({ choices: choices(packSize), addPhotos: false }).success;
    expect(parse('ps-500')).toBe(false);
    expect(parse(NEW_SIZE)).toBe(true);
  });
  it('sends null for a new size', () => {
    expect(
      toMergeBody('p-milk', {
        choices: [
          { requestSizeId: 's-500', packSize: 'ps-500' },
          { requestSizeId: 's-200', packSize: NEW_SIZE }
        ],
        addPhotos: true
      })
    ).toEqual({
      product_id: 'p-milk',
      sizes: [
        { request_size_id: 's-500', pack_size_id: 'ps-500' },
        { request_size_id: 's-200', pack_size_id: null }
      ],
      add_photos: true
    });
  });
});

describe('reject request', () => {
  it('needs a reason, and a message only for Other', () => {
    const ok = (reason: string, message = '') =>
      rejectRequestSchema.safeParse({ reason, message }).success;
    expect(ok('')).toBe(false);
    expect(ok('photos_not_usable')).toBe(true);
    expect(ok('other', '  ')).toBe(false);
    expect(ok('other', 'Please call us')).toBe(true);
    expect(toRejectBody({ reason: 'other', message: ' Call us ' })).toEqual({
      reason: 'other',
      message: 'Call us'
    });
  });
});

describe('requestToInput', () => {
  it('fills the product form, always Active, and keeps which size is which', () => {
    const input = requestToInput(request, []);
    expect(input).toMatchObject({
      productName: 'Amul Toned Milk Pouch',
      brand: { id: 'amul' },
      category: 'toned',
      productStatus: 'active',
      label: { care: '1800 000 0000' }
    });
    expect(input.packSizes).toMatchObject([
      { requestSizeId: 's-500', size: '500', unit: 'ml', mrp: '29.00' },
      { requestSizeId: 's-200', barcode: '8901262010030' }
    ]);
    expect(input.images.map(({ image }) => image.id)).toEqual(['ph-1', 'ph-2']);
  });
  it('leaves a brand we do not have open', () => {
    const input = requestToInput(productRequest({ brand: null, brand_name: 'Nilgiri' }), []);
    expect(input.brand).toBeNull();
  });
});

it('only somebody with the right and "All cities" may decide', () => {
  const permissions = ['catalog.approvals.approve'];
  expect(requestAbilities({ permissions, scopeLevel: 'platform' }).canDecide).toBe(true);
  expect(requestAbilities({ permissions, scopeLevel: 'city' }).canDecide).toBe(false);
  expect(requestAbilities({ permissions: [], scopeLevel: 'platform' }).canDecide).toBe(false);
});

it('says who was first', () => {
  const error = (code: string, more = {}) => new ApiError(409, { status: 409, code, ...more });
  expect(outdatedText(error('PRODUCT_REQUEST_WITHDRAWN'))).toMatch(/withdrew/);
  expect(outdatedText(error('PRODUCT_REQUEST_ALREADY_DECIDED', { decided_by: 'Ravi' }))).toBe(
    'Ravi already decided this request.'
  );
});
