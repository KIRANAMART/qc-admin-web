import { describe, expect, it } from 'vitest';
import { category, sampleCategories } from '../test-utils';
import { hideText, insideText, toSlug } from './lib/format';
import {
  buildTree,
  canHaveChildren,
  MAIN,
  parentOptions,
  reordered,
  searchTree,
  type CategoryNode
} from './lib/tree';
import { categorySchema, emptyCategory, toCategoryBody } from './schemas/category';

const names = (nodes: CategoryNode[]): unknown[] =>
  nodes.map(({ category: { name }, children }) =>
    children.length ? [name, names(children)] : name
  );
const byId = (id: string) => sampleCategories.find((one) => one.id === id)!;

describe('category tree', () => {
  it('builds branches in the order of the list', () => {
    expect(names(buildTree(sampleCategories))).toEqual([
      'Fruits and vegetables',
      [
        'Dairy, bread and eggs',
        [['Milk', ['Toned milk', 'Flavoured milk']], 'Curd and yoghurt', 'Eggs']
      ],
      'Cleaning'
    ]);
  });
  it('search keeps the parents of a match', () => {
    expect(names(searchTree(buildTree(sampleCategories), ' FLAV '))).toEqual([
      ['Dairy, bread and eggs', [['Milk', ['Flavoured milk']]]]
    ]);
    expect(searchTree(buildTree(sampleCategories), 'soap')).toEqual([]);
  });
  it('puts one branch in a new order and leaves the rest', () => {
    const next = reordered(sampleCategories, ['eggs', 'milk', 'curd']);
    expect(names(buildTree(next))[1]).toEqual([
      'Dairy, bread and eggs',
      ['Eggs', ['Milk', ['Toned milk', 'Flavoured milk']], 'Curd and yoghurt']
    ]);
  });
  it('only levels 1 and 2 without own products can have sub-categories', () => {
    expect(canHaveChildren(byId('dairy'))).toBe(true);
    expect(canHaveChildren(byId('cleaning'))).toBe(true);
    expect(canHaveChildren(byId('curd'))).toBe(false);
    expect(canHaveChildren(byId('toned'))).toBe(false);
  });
});

describe('parentOptions', () => {
  const option = (list: ReturnType<typeof parentOptions>, value: string) =>
    list.find((one) => one.value === value);
  it('a new category: why a place is closed is said in the list', () => {
    const options = parentOptions(sampleCategories);
    expect(options[0]).toEqual({
      value: MAIN,
      label: 'None, main category',
      disabled: false
    });
    expect(option(options, 'milk')).toMatchObject({
      label: 'Dairy, bread and eggs / Milk',
      disabled: false
    });
    expect(option(options, 'curd')).toMatchObject({ disabled: true });
    expect(option(options, 'curd')!.label).toContain('(holds products)');
    expect(option(options, 'toned')).toBeUndefined();
  });
  it('an existing one can not go into itself or make the tree too deep', () => {
    const options = parentOptions(sampleCategories, byId('milk'));
    expect(option(options, 'milk')).toBeUndefined();
    expect(option(options, 'toned')).toBeUndefined();
    expect(option(options, 'dairy')!.disabled).toBe(false);
    const two = [
      ...sampleCategories,
      category({ id: 'new', path: ['x', 'New'], products: 0, sub_categories: 0 })
    ];
    expect(option(parentOptions(two, byId('milk')), 'new')!.label).toContain('(too deep)');
  });
});

describe('texts', () => {
  it('counts what is inside', () => {
    expect(insideText({ sub_categories: 0, products: 0 })).toBe('');
    expect(insideText({ sub_categories: 1, products: 38 })).toBe('1 sub-category and 38 products');
    expect(hideText({ sub_categories: 0, products: 2 })).toContain('its 2 products');
  });
  it.each([
    ['Fruits & Vegetables', 'fruits-vegetables'],
    ['  Café  Drinks! ', 'cafe-drinks'],
    ["Baby's food", 'babys-food'],
    ['दूध', '']
  ])('makes a web address of %s', (name, slug) => expect(toSlug(name)).toBe(slug));
});

describe('category schema and body', () => {
  const valid = { ...emptyCategory(), name: 'Snacks', slug: 'snacks', productGroup: 'grocery' };
  const problems = (input: object) =>
    categorySchema.safeParse({ ...valid, ...input }).error?.issues.map(({ path }) => path[0]) ?? [];
  it('a main category needs a group, a sub-category follows its parent', () => {
    expect(problems({})).toEqual([]);
    expect(problems({ productGroup: undefined, name: 'S' }).toSorted()).toEqual([
      'name',
      'productGroup'
    ]);
    expect(problems({ productGroup: undefined, parentId: 'dairy' })).toEqual([]);
  });
  it.each(['Snacks', 'a--b', '-ab', 'a', 'a b'])('refuses the web address %s', (slug) =>
    expect(problems({ slug })).toEqual(['slug'])
  );
  it('sends group and food only for a main category; medicines are never food', () => {
    const input = categorySchema.parse(valid);
    expect(toCategoryBody(input)).toMatchObject({ parent_id: null, food: true });
    expect(toCategoryBody({ ...input, productGroup: 'basic_medicines' }).food).toBe(false);
    expect(toCategoryBody({ ...input, parentId: 'dairy' })).toEqual({
      name: 'Snacks',
      status: 'active',
      image_id: null,
      parent_id: 'dairy'
    });
  });
});
