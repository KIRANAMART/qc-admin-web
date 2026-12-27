import { describe, expect, it } from 'vitest';
import { askedFor } from '../lib/asked-attributes';
import { fieldName } from '../lib/gaps';
import { formAttributes, formCategories, product } from '../test-utils';
import {
  copyToInput,
  emptyProduct,
  newPackSize,
  packSizeName,
  productSchema,
  productToInput,
  type PackSizeInput,
  type ProductInput
} from './product';
import { sentRows, toProductBody } from './product-body';

const asked = (category: string) => askedFor(formAttributes, formCategories, category);
const row = (part: Partial<PackSizeInput>): PackSizeInput => ({ ...newPackSize(), ...part });
const draft = (part: Partial<ProductInput> = {}): ProductInput => ({
  ...emptyProduct(),
  productName: 'Amul Toned Milk',
  category: 'toned',
  ...part
});

/** Field -> first message. */
function problems(input: ProductInput): Record<string, string> {
  const { error } = productSchema(asked(input.category)).safeParse(input);
  const all = (error?.issues ?? []).map(
    ({ path, message }) => [fieldName(path as (string | number)[]), message] as const
  );
  return Object.fromEntries(all.toReversed());
}

describe('productSchema', () => {
  it('a name and a category are enough for a draft', () => {
    expect(problems(draft())).toEqual({});
    expect(problems({ ...emptyProduct(), productName: 'A' })).toEqual({
      productName: 'Enter 2 to 120 letters',
      category: 'Pick a category'
    });
  });

  it('wrong values stop a draft too (wireframe "Validation")', () => {
    const packSizes = [
      row({ size: '500', unit: 'ml', mrp: '0', sku: 'km_1', barcode: '8901262010017' }),
      row({ size: '0.5', unit: 'l', mrp: '100000' })
    ];
    expect(problems(draft({ packSizes }))).toEqual({
      'packSizes[0].mrp': 'More than ₹0',
      'packSizes[0].sku': '3 to 32: A-Z, 0-9 and hyphens',
      'packSizes[0].barcode': 'Check the number, the last digit does not fit',
      'packSizes[1].mrp': '₹0.01 to ₹99,999.99',
      'packSizes[1].size': 'Same as 500 ml'
    });
  });

  it('the same size is fine with another flavour', () => {
    const packSizes = ['v1', 'v2'].map((flavour) =>
      row({ size: '200', unit: 'ml', answers: { 'a-flavour': flavour } })
    );
    expect(problems(draft({ packSizes }))).toEqual({});
    packSizes[1]!.answers = { 'a-flavour': 'v1' };
    expect(problems(draft({ packSizes }))).toEqual({ 'packSizes[1].size': 'Same as 200 ml' });
  });

  it('finds a code that is there twice, however it is typed', () => {
    const packSizes = [
      row({ size: '1', sku: 'amul-1', barcode: '8901262010016' }),
      row({ size: '2', sku: 'AMUL-1', barcode: '8901 2620 10016' })
    ];
    expect(problems(draft({ packSizes }))).toEqual({
      'packSizes[1].sku': 'Used twice in this list',
      'packSizes[1].barcode': 'Used twice in this list'
    });
  });

  it('a row needs a size once something else is typed; an empty one does not count', () => {
    expect(problems(draft({ packSizes: [row({}), row({ mrp: '20' })] }))).toEqual({
      'packSizes[1].size': 'Enter a size above 0, up to 3 decimals'
    });
  });

  it('Active needs everything', () => {
    const missing = problems(draft({ productStatus: 'active' }));
    expect(missing).toMatchObject({
      brand: 'Pick a brand, or "No brand"',
      images: 'Add at least one image',
      packSizes: 'Add at least one active pack size',
      'answers.a-storage': 'Needed for Active',
      'label.fssai': 'Needed for food'
    });
    expect(problems(productToInput(product()))).toEqual({});
  });
});

describe('toProductBody', () => {
  it('sends every field, so nothing is emptied by accident', () => {
    const saved = product();
    const body = toProductBody(productToInput(saved), asked('toned'));
    expect(body).toMatchObject({
      name: 'Amul Toned Milk',
      brand_id: 'amul',
      unbranded: false,
      category_id: 'toned',
      tax_class_id: 'bread',
      sold_as: 'packed',
      status: 'active',
      no_prescription_needed: false,
      label: { role: 'manufacturer', importer: null, fssai: '10012000000000' }
    });
    expect(body.pack_sizes).toEqual([
      {
        id: 'ps-500',
        size: 500,
        unit: 'ml',
        mrp_paise: 2800,
        sku: 'PR-000482-1',
        barcode: '8901262010016',
        status: 'active',
        attributes: [{ attribute_id: 'a-flavour', value: null }]
      },
      expect.objectContaining({ id: 'ps-1000', size: 1, unit: 'l', mrp_paise: 5600 })
    ]);
    expect(body.images).toEqual([
      { image_id: 'front', pack_size_index: null, alt_text: null },
      { image_id: 'carton', pack_size_index: 1, alt_text: expect.stringContaining('1 l carton') }
    ]);
  });

  it('skips empty rows and points images to the right one', () => {
    const packSizes = [row({}), row({ size: '1', unit: 'kg', sku: ' km-9 ', mrp: '42.5' })];
    const [picture] = productToInput(product()).images;
    const input = draft({
      brand: { id: '', name: 'No brand' },
      packSizes,
      images: [{ ...picture!, packSizeKey: packSizes[1]!.key }]
    });
    expect(sentRows(input)).toEqual([1]);
    expect(toProductBody(input, asked('toned'))).toMatchObject({
      brand_id: null,
      unbranded: true,
      pack_sizes: [{ size: 1, sku: 'KM-9', mrp_paise: 4250 }],
      images: [{ pack_size_index: 0 }]
    });
  });

  it('a loose item has no label and no barcode; the tick is only for medicines', () => {
    const input = draft({
      soldAs: 'loose',
      noPrescription: true,
      packSizes: [row({ size: '1', barcode: '8901262010016' })]
    });
    const body = toProductBody(input, asked('toned'));
    expect(body.label).toBeNull();
    expect(body.pack_sizes[0]!.barcode).toBeNull();
    expect(body.no_prescription_needed).toBe(false);
  });
});

describe('copyToInput', () => {
  it('leaves out what belongs to one product only', () => {
    const copy = copyToInput(product({ no_prescription_needed: true }));
    expect(copy).toMatchObject({
      productName: 'Amul Toned Milk',
      productStatus: 'draft',
      images: []
    });
    expect(copy.noPrescription).toBe(false);
    expect(copy.packSizes).toEqual([
      expect.objectContaining({ id: null, size: '500', mrp: '28.00', sku: '', barcode: '' }),
      expect.objectContaining({ id: null, size: '1', mrp: '56.00', sku: '', barcode: '' })
    ]);
  });
});

it('names a pack size with its flavour', () => {
  const mango = row({ size: '200', unit: 'ml', answers: { 'a-flavour': 'v2' } });
  expect(packSizeName(mango, asked('toned').packSize)).toBe('200 ml, Mango');
  expect(packSizeName(row({}), [])).toBe('');
});
