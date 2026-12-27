import type { FileJob, ImportAbilities, ImportJob, ImportProduct } from './types';

export const allImportAbilities: ImportAbilities = {
  canImport: true,
  canViewProducts: true,
  canViewCategories: true,
  canViewBrands: true
};
export const importViewOnly: ImportAbilities = { ...allImportAbilities, canImport: false };

export const fileJob = (overrides: Partial<FileJob> = {}): FileJob => ({
  id: 'f-31',
  number: 'IM-000031',
  kind: 'import',
  status: 'checked',
  waiting_in_queue: false,
  file_name: 'winter-products.csv',
  rows: 512,
  options: { mode: 'add_and_change' },
  products: null,
  problem: null,
  has_file: true,
  has_error_file: true,
  created_by: 'Sana Qureshi',
  created_at: '2026-12-27T05:00:00+00:00',
  started_at: null,
  finished_at: null,
  ...overrides
});

export const exportJob = (overrides: Partial<FileJob> = {}): FileJob =>
  fileJob({
    id: 'f-30',
    number: 'EX-000030',
    kind: 'export',
    status: 'done',
    file_name: 'products-2026-12-26.csv',
    rows: 171,
    products: 88,
    options: { category_id: 'milk', brand_id: null, status: 'active', columns: 'prices' },
    has_error_file: false,
    created_at: '2026-12-26T09:00:00+00:00',
    ...overrides
  });

export const sampleFiles: FileJob[] = [
  fileJob(),
  exportJob(),
  exportJob({ id: 'f-29', number: 'EX-000029', status: 'failed', products: null, has_file: false }),
  exportJob({ id: 'f-20', number: 'EX-000020', has_file: false }),
  fileJob({
    id: 'f-19',
    number: 'IM-000019',
    status: 'done',
    file_name: 'snacks.csv',
    rows: 40,
    products: 22
  })
];

/** Checked an hour ago: 40 new (3 drafts), 25 changed, 4 left out, 2 the same as before. */
export const importJob = (overrides: Partial<ImportJob> = {}): ImportJob => ({
  id: 'f-31',
  number: 'IM-000031',
  status: 'checked',
  waiting_in_queue: false,
  file_name: 'winter-products.csv',
  mode: 'add_and_change',
  rows: 90,
  ignored_columns: [],
  counts: {
    products: 71,
    checked: 71,
    new: 40,
    changed: 25,
    unchanged: 2,
    drafts: 3,
    left_out: 4,
    left_out_rows: 6,
    saved: 0,
    lower_mrps: 1
  },
  problem: null,
  goes_on_at_line: null,
  has_file: true,
  has_error_file: true,
  created_by: 'Sana Qureshi',
  created_at: new Date(Date.now() - 3_700_000).toISOString(),
  checked_at: new Date(Date.now() - 3_600_000).toISOString(),
  started_at: null,
  finished_at: null,
  ...overrides
});

export const importProduct = (overrides: Partial<ImportProduct> = {}): ImportProduct => ({
  id: 'ip-1',
  name: 'Masala Peanuts',
  lines: [2, 3],
  status: 'checked',
  action: 'create',
  product_id: null,
  draft: false,
  missing: [],
  changed_columns: [],
  problems: [],
  ...overrides
});

export const importProducts = {
  new: [importProduct()],
  changed: [
    importProduct({
      id: 'ip-2',
      name: 'Amul Toned Milk',
      lines: [5],
      action: 'change',
      product_id: 'p-milk',
      changed_columns: ['mrp', 'description']
    })
  ],
  drafts: [
    importProduct({
      id: 'ip-3',
      name: 'Ragi Flour',
      lines: [9],
      draft: true,
      missing: ['Tax class']
    })
  ],
  left_out: [
    importProduct({
      id: 'ip-4',
      name: 'Oat Cookies',
      lines: [14, 15],
      status: 'left_out',
      action: null,
      problems: [
        { line: 14, column: 'brand', value: 'Crispo', message: 'This brand does not exist.' },
        { line: 15, column: '', value: '', message: 'Same size as line 14.' }
      ]
    })
  ],
  unchanged: []
} satisfies Record<string, ImportProduct[]>;
