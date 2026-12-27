import { describe, expect, it } from 'vitest';
import { attribute, brand, image, taxClass } from '@/features/catalog-masters/test-utils';
import { emptyProduct, newPackSize, type ProductInput } from '../schemas/product';
import { formAttributes, formCategories, listItem, product } from '../test-utils';
import { answerProblem, fromSavedAnswers, toAnswerBody } from './answers';
import { askedFor } from './asked-attributes';
import { isBarcode } from './barcode';
import { categoryOptions } from './category-options';
import { hideText, imagePlace, missingText } from './format';
import { fieldName, isImported, productGaps } from './gaps';
import { mrpText } from './list-text';
import { formatPaise, toPaise, toRupees } from './money';
import { sizeKey, sizeLabel, toSize } from './pack-size';
import { copyProductHref, editProductHref } from './paths';
import { productAbilities } from './permissions';
import { formField } from './server-fields';

const asked = (category: string) => askedFor(formAttributes, formCategories, category);
const codes = (list: { code: string }[]) => list.map(({ code }) => code);

describe('money', () => {
  it.each([
    ['28', 2800],
    ['28.5', 2850],
    ['0.01', 1],
    ['1,028.50', 102850],
    ['19.99', 1999]
  ])('reads %s without losing a paisa', (text, paise) => expect(toPaise(text)).toBe(paise));
  it.each(['', '28.555', '-1', 'abc', '1e3'])('refuses "%s"', (text) =>
    expect(toPaise(text)).toBeNull()
  );
  it('writes paise', () => {
    expect(toRupees(1905)).toBe('19.05');
    expect(formatPaise(10280050)).toBe('₹1,02,800.50');
  });
});

describe('pack sizes', () => {
  it('knows that 0.5 l and 500 ml are the same', () => {
    expect(sizeKey(0.5, 'l')).toBe(sizeKey(500, 'ml'));
    expect(sizeKey(1, 'kg')).toBe(sizeKey(1000, 'g'));
    expect(sizeKey(1, 'piece')).not.toBe(sizeKey(1, 'pack'));
  });
  it('takes sizes above 0 with up to 3 decimals', () => {
    expect(toSize(' 0.125 ')).toBe(0.125);
    expect(['0', '1.2345', 'x', ''].map(toSize)).toEqual([null, null, null, null]);
    expect([sizeLabel(6, 'piece'), sizeLabel(1, 'pack')]).toEqual(['6 pieces', '1 pack']);
  });
});

describe('isBarcode', () => {
  it.each(['8901262010016', '96385074', '036000291452', '10012345678902'])('takes %s', (code) =>
    expect(isBarcode(code)).toBe(true)
  );
  it.each(['8901262010017', '123', '89012620100AB'])('refuses %s', (code) =>
    expect(isBarcode(code)).toBe(false)
  );
});

describe('askedFor', () => {
  it('asks food more than soap, and never the pack size itself', () => {
    expect(codes(asked('toned').product)).toEqual([
      'food_type',
      'storage',
      'shelf_life',
      'country_of_origin'
    ]);
    expect(codes(asked('toned').packSize)).toEqual(['flavour']);
    expect(codes(asked('cleaning').product)).toEqual(['storage', 'country_of_origin']);
  });
  it('before a category is picked only what counts everywhere', () => {
    expect(codes(asked('').product)).toEqual(['storage', 'country_of_origin']);
  });
  it('knows a medicine by its main category', () => {
    expect(asked('fever')).toMatchObject({ medicine: true, food: false });
  });
});

describe('answers', () => {
  const life = formAttributes.find(({ code }) => code === 'shelf_life')!;
  const own = attribute({ id: 'fat', type: 'number', min_value: null, max_value: null });
  it('checks numbers by their limits', () => {
    expect(answerProblem({ [life.id]: '3' }, life)).toBeNull();
    expect(answerProblem({ [life.id]: '1826' }, life)).toBe('Enter a whole number, 1 to 1,825');
    expect(answerProblem({ [life.id]: '1.5' }, life)).toMatch(/whole number/);
    expect(answerProblem({ fat: '3.125' }, own)).toBeNull();
    expect(answerProblem({ fat: '3.1255' }, own)).toMatch(/3 decimals/);
    expect(answerProblem({}, life)).toBeNull();
  });
  it('sends numbers as numbers, yes and no as booleans, nothing as null', () => {
    const organic = attribute({ id: 'organic', type: 'boolean' });
    const list = [life, organic, own];
    expect(toAnswerBody({ [life.id]: '3', organic: 'no', gone: 'x' }, list)).toEqual([
      { attribute_id: life.id, value: 3 },
      { attribute_id: 'organic', value: false },
      { attribute_id: 'fat', value: null }
    ]);
    expect(fromSavedAnswers([{ attribute_id: 'organic', value: false }])).toEqual({
      organic: 'no'
    });
  });
});

describe('productGaps', () => {
  const full: ProductInput = {
    ...emptyProduct(),
    productName: 'Amul Toned Milk',
    brand: { id: brand().id, name: 'Amul' },
    category: 'toned',
    taxClass: { id: taxClass().id, name: 'Fresh milk' },
    packSizes: [{ ...newPackSize(), size: '500', unit: 'ml', mrp: '28' }],
    images: [{ image: image(), packSizeKey: null, altText: '' }],
    answers: { 'a-food': 'Veg', 'a-storage': 'Chilled', 'a-life': '3', 'a-origin': 'c-in' },
    label: {
      role: 'manufacturer',
      maker: 'Example',
      care: '1800',
      importer: '',
      fssai: '10012000000000',
      ingredients: 'Milk',
      nutrition: ''
    }
  };
  const fields = (part: Partial<ProductInput>) => {
    const input = { ...full, ...part };
    return productGaps(input, asked(input.category)).map(({ path }) => fieldName(path));
  };

  it('has none for a complete product', () => expect(fields({})).toEqual([]));
  it('names every empty field', () => {
    expect(
      fields({
        brand: null,
        taxClass: null,
        images: [],
        packSizes: [{ ...newPackSize(), size: '500' }],
        answers: { ...full.answers, 'a-life': '' },
        label: { ...full.label, fssai: '' }
      })
    ).toEqual(['brand', 'packSizes[0].mrp', 'images', 'answers.a-life', 'taxClass', 'label.fssai']);
  });
  it('needs one pack size on sale', () => {
    expect(fields({ packSizes: [{ ...full.packSizes[0]!, status: 'hidden' }] })).toEqual([
      'packSizes'
    ]);
  });
  it('a loose item has no label', () => {
    expect(fields({ soldAs: 'loose', label: emptyProduct().label })).toEqual([]);
  });
  it('imported goods need the importer, unless the importer is the name on the label', () => {
    const answers = { ...full.answers, 'a-origin': 'c-ch' };
    expect(isImported({ ...full, answers }, asked('toned'))).toBe(true);
    expect(fields({ answers })).toEqual(['label.importer']);
    expect(fields({ answers, label: { ...full.label, role: 'importer' } })).toEqual([]);
  });
  it('a medicine needs the check of a pharmacist', () => {
    expect(fields({ category: 'fever' })).toEqual(['noPrescription']);
  });
  it('an image that could not be read does not count', () => {
    const broken = image({ status: 'failed' });
    expect(fields({ images: [{ image: broken, packSizeKey: null, altText: '' }] })).toEqual([
      'images'
    ]);
  });
});

describe('formField', () => {
  const milk = asked('toned');
  it.each([
    ['brand_id', 'brand'],
    ['label.fssai', 'label.fssai'],
    ['attributes.shelf_life', 'answers.a-life'],
    // The second row that was sent is the third of the form: one was left empty.
    ['pack_sizes.1.mrp_paise', 'packSizes[2].mrp'],
    ['pack_sizes.0.attributes.flavour', 'packSizes[0].answers.a-flavour'],
    ['pack_sizes.7.sku', 'packSizes'],
    ['images.0.image_id', 'images'],
    ['something_new', null]
  ])('%s -> %s', (field, name) => expect(formField(field, milk, [0, 2])).toBe(name));
});

describe('texts and links', () => {
  it('says what a draft still needs', () => {
    const missing = [
      { field: 'pack_sizes.0.mrp_paise', message: '' },
      { field: 'pack_sizes.1.mrp_paise', message: '' },
      { field: 'tax_class_id', message: '' },
      { field: 'label.maker', message: '' },
      { field: 'attributes.storage', message: 'Fill in Storage.' }
    ];
    expect(missingText(missing)).toBe('Missing: MRP, tax class and 2 more');
    expect(missingText([])).toBe('Ready to be made active');
  });
  it('shows the lowest MRP', () => {
    expect(mrpText(listItem())).toBe('MRP from ₹28.00');
    expect(mrpText(listItem({ pack_sizes: 1 }))).toBe('MRP ₹28.00');
    expect(mrpText(listItem({ from_mrp_paise: null }))).toBe('No MRP yet');
  });
  it('says where an image is shown', () => {
    expect([0, 1].map((index) => imagePlace(product(), index))).toEqual([
      'Main image, all sizes',
      '1 l'
    ]);
  });
  it('counts pack sizes in the question before hiding', () => {
    expect(hideText(1)).toContain('its pack size');
    expect(hideText(3)).toContain('all 3 pack sizes');
  });
  it('builds links', () => {
    expect(editProductHref('PR-000482', 'pack_sizes.0.mrp_paise')).toBe(
      '/dashboard/catalog/products/PR-000482/edit?field=pack_sizes.0.mrp_paise'
    );
    expect(copyProductHref('PR-000482')).toBe('/dashboard/catalog/products/new?copy=PR-000482');
  });
});

describe('categoryOptions', () => {
  it('offers only the end of a branch to a product', () => {
    const ends = categoryOptions(formCategories, 'milk', { onlyEnds: true });
    expect(ends.map(({ value }) => value)).toEqual(['toned', 'flavoured']);
    expect(categoryOptions(formCategories, 'milk toned')).toHaveLength(1);
  });
});

describe('productAbilities', () => {
  it('changes need the action and "All cities"', () => {
    const permissions = ['catalog.products.view', 'catalog.products.edit', 'catalog.brands.create'];
    expect(productAbilities({ permissions, scopeLevel: 'platform' })).toMatchObject({
      canCreate: false,
      canEdit: true,
      canCreateBrand: true,
      canCreateTax: false
    });
    expect(productAbilities({ permissions, scopeLevel: 'city' })).toMatchObject({
      canEdit: false,
      canCreateBrand: false
    });
  });
});
