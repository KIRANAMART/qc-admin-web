import type { ProductMatch, ProductRequest, RequestAbilities, RequestListItem } from './types';

export const allRequestAbilities: RequestAbilities = {
  canDecide: true,
  canViewCategories: true,
  canViewProducts: true,
  canViewVendors: true
};
export const requestViewOnly: RequestAbilities = {
  canDecide: false,
  canViewCategories: false,
  canViewProducts: false,
  canViewVendors: false
};

const vendor = { id: 'v-fresh', name: 'Fresh Corner Foods', number: 'VN-000018' };

export const requestMatch = (overrides: Partial<ProductMatch> = {}): ProductMatch => ({
  product_id: 'p-milk',
  number: 'PR-000482',
  name: 'Amul Toned Milk',
  brand_name: 'Amul',
  image: null,
  match: 'similar',
  sold_as: 'packed',
  status: 'active',
  pack_sizes: [
    { id: 'ps-500', label: '500 ml', mrp_paise: 2800, barcode: '8901262010016', status: 'active' },
    { id: 'ps-1000', label: '1 l', mrp_paise: 5600, barcode: '8901262010023', status: 'active' }
  ],
  sizes: [{ request_size_id: 's-500', pack_size_id: 'ps-500', same: 'size' }],
  ...overrides
});

/** Milk that looks like one we have, in a size we have and one we don't. All data is made up. */
export const productRequest = (overrides: Partial<ProductRequest> = {}): ProductRequest => ({
  id: 'r-milk',
  number: 'NP-000214',
  name: 'Amul Toned Milk Pouch',
  brand: { id: 'amul', name: 'Amul', status: 'active' },
  brand_name: 'Amul',
  unbranded: false,
  category: {
    id: 'toned',
    path: ['Dairy, bread and eggs', 'Milk', 'Toned milk'],
    food: true,
    medicine: false
  },
  sold_as: 'packed',
  label: {
    maker: 'Example Dairy Union Ltd, Plot 4, Milk Road, Anand 388001',
    care: '1800 000 0000',
    fssai: '10012000000000',
    ingredients: 'Toned milk'
  },
  sizes: [
    {
      id: 's-500',
      size: 500,
      unit: 'ml',
      label: '500 ml',
      mrp_paise: 2900,
      barcode: null,
      pack_size_id: null,
      added: false
    },
    {
      id: 's-200',
      size: 200,
      unit: 'ml',
      label: '200 ml',
      mrp_paise: 1200,
      barcode: '8901262010030',
      pack_size_id: null,
      added: false
    }
  ],
  attributes: [
    { attribute_id: 'a-food', code: 'food_type', name: 'Food type', value: 'Veg', display: 'Veg' },
    {
      attribute_id: 'a-life',
      code: 'shelf_life',
      name: 'Shelf life',
      value: 2,
      display: '2 days'
    }
  ],
  photos: [
    {
      id: 'ph-1',
      file_name: 'front.jpg',
      kind: 'front',
      url: '/photo-front.jpg',
      width: 1200,
      height: 1200,
      image_id: null
    },
    {
      id: 'ph-2',
      file_name: 'back.jpg',
      kind: 'back',
      url: '/photo-back.jpg',
      width: 1200,
      height: 1200,
      image_id: null
    }
  ],
  match: 'similar',
  matches: [requestMatch()],
  status: 'waiting',
  decision: null,
  decided_at: null,
  decided_by: null,
  reject_reason: null,
  message: null,
  product: null,
  listings: 0,
  previous: null,
  next: null,
  vendor: { ...vendor, active: true, city: 'Bengaluru', requests: 12, approved: 9 },
  vendor_note: 'We sell about 60 a day.',
  sent_at: '2026-12-24T05:30:00+00:00',
  sent_by: 'Meena Iyer',
  withdrawn_at: null,
  withdrawn_by: null,
  ...overrides
});

export const requestListItem = (overrides: Partial<RequestListItem> = {}): RequestListItem => ({
  id: 'r-milk',
  number: 'NP-000214',
  name: 'Amul Toned Milk Pouch',
  brand: { id: 'amul', name: 'Amul' },
  brand_name: 'Amul',
  unbranded: false,
  category: { id: 'toned', path: ['Dairy, bread and eggs', 'Milk', 'Toned milk'] },
  match: 'similar',
  photo_url: null,
  status: 'waiting',
  decision: null,
  decided_at: null,
  decided_by: null,
  reject_reason: null,
  product: null,
  sent_at: '2026-12-24T05:30:00+00:00',
  vendor,
  ...overrides
});

export const sampleRequests: RequestListItem[] = [
  requestListItem(),
  requestListItem({
    id: 'r-chips',
    number: 'NP-000215',
    name: 'Nilgiri Banana Chips',
    brand: null,
    brand_name: 'Nilgiri Kitchen',
    match: 'none',
    vendor: { id: 'v-hill', name: 'Hill Snacks', number: 'VN-000021' },
    sent_at: '2026-12-26T08:00:00+00:00'
  }),
  requestListItem({
    id: 'r-butter',
    number: 'NP-000216',
    name: 'Amul Butter 100 g',
    match: 'same_barcode',
    sent_at: '2026-12-26T09:00:00+00:00'
  })
];

/** One page as the backend sends it, with the counts of the tabs. */
export function requestPage(data: RequestListItem[], all: RequestListItem[] = data) {
  const count = (status: string) => all.filter((one) => one.status === status).length;
  return {
    data,
    links: { first: null, last: null, prev: null, next: null },
    meta: {
      current_page: 1,
      from: data.length ? 1 : null,
      last_page: 1,
      links: [],
      path: null,
      per_page: 25,
      to: data.length || null,
      total: data.length,
      status_counts: {
        all: all.length,
        waiting: count('waiting'),
        approved: count('approved'),
        rejected: count('rejected'),
        withdrawn: count('withdrawn')
      }
    }
  };
}
