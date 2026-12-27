import type { Attribute } from '@/features/catalog-masters/attributes/types';
import type { Category } from '@/features/catalog-masters/categories/types';
import {
  attribute,
  category,
  image,
  sampleAttributes,
  sampleCategories
} from '@/features/catalog-masters/test-utils';
import type { Product, ProductAbilities, ProductListItem } from './types';

export const allProductAbilities: ProductAbilities = {
  canCreate: true,
  canEdit: true,
  canDelete: true,
  canViewHistory: true,
  canImport: true,
  canViewCategories: true,
  canViewBrands: true,
  canViewTax: true,
  canCreateBrand: true,
  canCreateTax: true
};
export const productViewOnly: ProductAbilities = {
  canCreate: false,
  canEdit: false,
  canDelete: false,
  canViewHistory: true,
  canImport: false,
  canViewCategories: false,
  canViewBrands: false,
  canViewTax: false,
  canCreateBrand: false,
  canCreateTax: false
};

/** The masters of KAN-374 plus a country of origin and a category for medicines. */
export const formAttributes: Attribute[] = [
  ...sampleAttributes,
  attribute({
    id: 'a-origin',
    code: 'country_of_origin',
    name: 'Country of origin',
    belongs_to: 'product',
    used_in: 'all_categories',
    categories: [],
    built_in: true,
    required: true,
    values: [
      { id: 'c-in', code: 'in', label: 'India', products: 1 },
      { id: 'c-ch', code: 'ch', label: 'Switzerland', products: 0 }
    ]
  })
];
export const formCategories: Category[] = [
  ...sampleCategories,
  category({
    id: 'medicines',
    parent_id: null,
    level: 1,
    path: ['Basic medicines'],
    name: 'Basic medicines',
    slug: 'basic-medicines',
    product_group: 'basic_medicines',
    food: false,
    products: 1,
    sub_categories: 1
  }),
  category({
    id: 'fever',
    parent_id: 'medicines',
    path: ['Basic medicines', 'Fever and pain'],
    name: 'Fever and pain',
    slug: 'fever-and-pain',
    food: false,
    products: 1,
    sub_categories: 0
  })
];

const packSize = (overrides: Partial<Product['pack_sizes'][number]> = {}) => ({
  id: 'ps-500',
  label: '500 ml',
  size: 500,
  unit: 'ml' as const,
  mrp_paise: 2800,
  sku: 'PR-000482-1',
  barcode: '8901262010016',
  status: 'active' as const,
  attributes: [],
  ...overrides
});

const answer = (id: string, name: string, value: string | number, display = String(value)) => ({
  attribute_id: id,
  code: name.toLowerCase().replaceAll(' ', '_'),
  name,
  value,
  display
});

/** An active product with everything filled in. All data is made up. */
export const product = (overrides: Partial<Product> = {}): Product => ({
  id: 'p-milk',
  number: 'PR-000482',
  name: 'Amul Toned Milk',
  brand: { id: 'amul', name: 'Amul' },
  unbranded: false,
  category: {
    id: 'toned',
    path: ['Dairy, bread and eggs', 'Milk', 'Toned milk'],
    food: true,
    medicine: false
  },
  tax_class: { id: 'bread', name: 'Bread', hsn_code: '1905', gst_rate: 0 },
  description: 'Pasteurised toned milk with 3% fat.',
  sold_as: 'packed',
  status: 'active',
  status_changed_at: '2026-12-19T11:50:00+00:00',
  status_changed_by: 'Ravi Kumar',
  hidden_because: null,
  no_prescription_needed: false,
  no_prescription_at: null,
  no_prescription_by: null,
  label: {
    role: 'manufacturer',
    maker: 'Example Dairy Union Ltd, Plot 4, Milk Road, Anand 388001',
    care: '1800 000 0000, care@example.com',
    importer: null,
    fssai: '10012000000000',
    ingredients: 'Toned milk. Contains milk.',
    nutrition: '58 kcal, protein 3 g'
  },
  pack_sizes: [
    packSize(),
    packSize({
      id: 'ps-1000',
      label: '1 l',
      size: 1,
      unit: 'l',
      mrp_paise: 5600,
      sku: 'PR-000482-2',
      barcode: '8901262010023'
    })
  ],
  attributes: [
    answer('a-food', 'Food type', 'Veg'),
    answer('a-storage', 'Storage', 'Chilled'),
    answer('a-life', 'Shelf life', 3, '3 days'),
    answer('a-origin', 'Country of origin', 'c-in', 'India')
  ],
  images: [
    { image: image({ id: 'front', file_name: 'amul-toned-500.jpg' }), pack_size_id: null },
    {
      image: image({
        id: 'carton',
        file_name: 'amul-toned-1l.jpg',
        alt_text: 'Amul Toned Milk, 1 l carton, front'
      }),
      pack_size_id: 'ps-1000'
    }
  ],
  missing: [],
  version: 7,
  created_by: 'Sana Qureshi',
  updated_by: 'Ravi Kumar',
  created_at: '2026-12-10T05:35:00+00:00',
  updated_at: '2026-12-20T13:10:00+00:00',
  ...overrides
});

export const listItem = (overrides: Partial<ProductListItem> = {}): ProductListItem => ({
  id: 'p-milk',
  number: 'PR-000482',
  name: 'Amul Toned Milk',
  image: null,
  brand: { id: 'amul', name: 'Amul' },
  unbranded: false,
  category: { id: 'toned', path: ['Dairy, bread and eggs', 'Milk', 'Toned milk'] },
  pack_sizes: 2,
  matched_pack_size: null,
  from_mrp_paise: 2800,
  status: 'active',
  hidden_because: null,
  missing: [],
  version: 7,
  updated_by: 'Ravi Kumar',
  updated_at: '2026-12-20T13:10:00+00:00',
  ...overrides
});

export const sampleProducts: ProductListItem[] = [
  listItem(),
  listItem({
    id: 'p-dolo',
    number: 'PR-000501',
    name: 'Paracetamol 500 mg tablets',
    brand: null,
    unbranded: true,
    category: { id: 'fever', path: ['Basic medicines', 'Fever and pain'] },
    pack_sizes: 1,
    from_mrp_paise: null,
    status: 'draft',
    hidden_because: 'draft',
    missing: [
      { field: 'pack_sizes.0.mrp_paise', message: 'Needed for Active' },
      { field: 'tax_class_id', message: 'Pick a tax class.' }
    ]
  }),
  listItem({
    id: 'p-cola',
    number: 'PR-000377',
    name: 'Old Town Rusk',
    brand: { id: 'old-town', name: 'Old Town Bakers' },
    status: 'hidden',
    hidden_because: 'hidden'
  })
];
