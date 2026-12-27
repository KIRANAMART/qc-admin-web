import type { Attribute } from './attributes/types';
import type { Brand } from './brands/types';
import type { Category } from './categories/types';
import type { CatalogAbilities, CatalogImage } from './shared/types';
import type { TaxClass } from './tax-classes/types';

export const allAbilities: CatalogAbilities = {
  canCreate: true,
  canEdit: true,
  canDelete: true,
  canViewProducts: true,
  canViewHistory: true
};
export const viewOnly: CatalogAbilities = {
  canCreate: false,
  canEdit: false,
  canDelete: false,
  canViewProducts: true,
  canViewHistory: true
};

const changed = {
  created_at: '2026-12-01T10:00:00+00:00',
  updated_at: '2026-12-18T06:35:00+00:00',
  updated_by: 'Sana Qureshi'
};

export const image = (overrides: Partial<CatalogImage> = {}): CatalogImage => ({
  id: 'img1',
  file_name: 'picture.png',
  alt_text: null,
  status: 'ready',
  sizes: null,
  ...overrides
});

export const category = (overrides: Partial<Category> = {}): Category => ({
  id: 'milk',
  parent_id: 'dairy',
  level: 2,
  path: ['Dairy, bread and eggs', 'Milk'],
  name: 'Milk',
  slug: 'milk',
  product_group: null,
  food: true,
  status: 'active',
  image: null,
  visible: true,
  products: 38,
  sub_categories: 2,
  children_version: 'milk-v1',
  version: 3,
  ...changed,
  ...overrides
});

const dairy = 'Dairy, bread and eggs';

/** Three main categories; Dairy has three sub-categories and Milk two more below it. */
export const sampleCategories: Category[] = [
  category({
    id: 'veg',
    parent_id: null,
    level: 1,
    path: ['Fruits and vegetables'],
    name: 'Fruits and vegetables',
    slug: 'fruits-and-vegetables',
    product_group: 'fruits_vegetables',
    products: 84,
    sub_categories: 0
  }),
  category({
    id: 'dairy',
    parent_id: null,
    level: 1,
    path: [dairy],
    name: dairy,
    slug: 'dairy-bread-and-eggs',
    product_group: 'dairy',
    products: 96,
    sub_categories: 5
  }),
  category(),
  category({
    id: 'toned',
    parent_id: 'milk',
    level: 3,
    path: [dairy, 'Milk', 'Toned milk'],
    name: 'Toned milk',
    slug: 'toned-milk',
    products: 22,
    sub_categories: 0
  }),
  category({
    id: 'flavoured',
    parent_id: 'milk',
    level: 3,
    path: [dairy, 'Milk', 'Flavoured milk'],
    name: 'Flavoured milk',
    slug: 'flavoured-milk',
    products: 16,
    sub_categories: 0
  }),
  category({
    id: 'curd',
    path: [dairy, 'Curd and yoghurt'],
    name: 'Curd and yoghurt',
    slug: 'curd-and-yoghurt',
    products: 31,
    sub_categories: 0
  }),
  category({
    id: 'eggs',
    path: [dairy, 'Eggs'],
    name: 'Eggs',
    slug: 'eggs',
    products: 27,
    sub_categories: 0
  }),
  category({
    id: 'cleaning',
    parent_id: null,
    level: 1,
    path: ['Cleaning'],
    name: 'Cleaning',
    slug: 'cleaning',
    product_group: 'grocery',
    food: false,
    status: 'hidden',
    visible: false,
    products: 0,
    sub_categories: 0
  })
];

export const categoryList = (data: Category[] = sampleCategories, mainVersion = 'main-v1') => ({
  data,
  meta: {
    total: data.length,
    main_categories: data.filter(({ parent_id: parent }) => parent === null).length,
    main_version: mainVersion
  }
});

export const brand = (overrides: Partial<Brand> = {}): Brand => ({
  id: 'britannia',
  name: 'Britannia',
  image: null,
  price_rule: 'up_to_mrp',
  max_discount_percent: null,
  registered: true,
  registered_at: '2026-12-10T10:00:00+00:00',
  registered_by: 'Sana Qureshi',
  status: 'active',
  products: 41,
  version: 2,
  ...changed,
  ...overrides
});

export const sampleBrands: Brand[] = [
  brand({ id: 'amul', name: 'Amul', products: 64 }),
  brand(),
  brand({
    id: 'kms',
    name: 'KiranaMart Select',
    price_rule: 'max_discount',
    max_discount_percent: 10,
    products: 28
  }),
  brand({ id: 'nandini', name: 'Nandini', price_rule: 'mrp_only', products: 9 }),
  brand({
    id: 'old-town',
    name: 'Old Town Bakers',
    registered: false,
    status: 'hidden',
    products: 7
  }),
  brand({ id: 'sunrise', name: 'Sunrise Spices', registered: false, products: 0 })
];

export const paged = <T>(data: T[], total = data.length) => ({
  data,
  meta: { total, current_page: 1, last_page: 1, per_page: 20 }
});

export const attribute = (overrides: Partial<Attribute> = {}): Attribute => ({
  id: 'a-flavour',
  code: 'flavour',
  name: 'Flavour',
  type: 'choice',
  belongs_to: 'pack_size',
  used_in: 'main_categories',
  categories: [{ id: 'dairy', name: dairy }],
  built_in: false,
  required: false,
  status: 'active',
  unit: null,
  min_value: null,
  max_value: null,
  values: [
    { id: 'v1', code: null, label: 'Vanilla', products: 31 },
    { id: 'v2', code: null, label: 'Mango', products: 18 },
    { id: 'v3', code: null, label: 'Chocolate', products: 24 },
    { id: 'v4', code: null, label: 'Coffee', products: 0 }
  ],
  products: 73,
  products_without_answer: 23,
  version: 4,
  ...changed,
  ...overrides
});

const values = (...labels: string[]) =>
  labels.map((label) => ({ id: label, code: label, label, products: 0 }));
const builtIn = (overrides: Partial<Attribute>) =>
  attribute({
    built_in: true,
    belongs_to: 'product',
    used_in: 'all_categories',
    categories: [],
    required: true,
    ...overrides
  });

/** Four built in, then two own. */
export const sampleAttributes: Attribute[] = [
  builtIn({
    id: 'a-pack',
    code: 'pack_size',
    name: 'Pack size',
    type: 'measure',
    belongs_to: 'pack_size',
    values: values('g', 'kg', 'ml', 'l', 'piece', 'pack')
  }),
  builtIn({
    id: 'a-food',
    code: 'food_type',
    name: 'Food type',
    used_in: 'food_only',
    values: values('Veg', 'Non-veg')
  }),
  builtIn({
    id: 'a-storage',
    code: 'storage',
    name: 'Storage',
    values: values('Room temperature', 'Chilled', 'Frozen')
  }),
  builtIn({
    id: 'a-life',
    code: 'shelf_life',
    name: 'Shelf life',
    type: 'number',
    used_in: 'food_only',
    unit: 'days',
    min_value: 1,
    max_value: 1825,
    values: []
  }),
  attribute(),
  attribute({
    id: 'a-fragrance',
    code: 'fragrance',
    name: 'Fragrance',
    categories: [{ id: 'cleaning', name: 'Cleaning' }],
    status: 'hidden',
    values: values('Lemon', 'Rose', 'Pine', 'Jasmine', 'Lavender', 'Ocean'),
    products: 0,
    products_without_answer: 0
  })
];

export const taxClass = (overrides: Partial<TaxClass> = {}): TaxClass => ({
  id: 'biscuits',
  name: 'Biscuits',
  hsn_code: '1905',
  gst_rate: 5,
  note: null,
  products: 88,
  version: 1,
  ...changed,
  ...overrides
});

// Made up for tests. A CA has to confirm the real codes and rates.
export const sampleTaxClasses: TaxClass[] = [
  taxClass({
    id: 'aerated',
    name: 'Aerated drinks',
    hsn_code: '220210',
    gst_rate: 40,
    products: 36
  }),
  taxClass(),
  taxClass({ id: 'bread', name: 'Bread', gst_rate: 0, products: 19 }),
  taxClass({
    id: 'cleaning',
    name: 'Cleaning products',
    hsn_code: '3402',
    gst_rate: 18,
    products: 52
  }),
  taxClass({ id: 'soap', name: 'Toilet soap', hsn_code: '3401', products: 0 })
];

export const taxClassList = (data: TaxClass[] = sampleTaxClasses) => {
  const list = paged(data);
  return { ...list, meta: { ...list.meta, gst_rates: [0, 5, 18, 40] } };
};
