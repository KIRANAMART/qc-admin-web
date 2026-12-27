import type { ExportBody } from '../types';

export const fileKeys = {
  lists: ['catalog', 'files', 'list'] as const,
  list: (page: number) => ['catalog', 'files', 'list', page] as const,
  exportCount: (filters: ExportBody) => ['catalog', 'files', 'export-count', filters] as const,
  /** Id or number, as in the address of the page. */
  import: (id: string) => ['catalog', 'files', 'import', id] as const,
  importProducts: (id: string) => ['catalog', 'files', 'import-products', id] as const,
  /** With the status: the check and the import both change what happens with a product. */
  importProductsPage: (id: string, status: string, show: string, page: number) =>
    ['catalog', 'files', 'import-products', id, status, show, page] as const
};
