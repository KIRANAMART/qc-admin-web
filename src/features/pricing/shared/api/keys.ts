import type { HistoryParams } from '../../history/api/use-price-history';
import type { PriceListParams } from '../../price-list/api/use-price-list';
import type { DownloadFilters } from '../../price-files/types';

export const priceKeys = {
  all: ['pricing'] as const,
  stores: ['pricing', 'stores'] as const,
  /** Everything that shows a price: the list, one pack size, the history. */
  prices: ['pricing', 'prices'] as const,
  list: (params: PriceListParams) => ['pricing', 'prices', 'list', params] as const,
  packSize: (id: string) => ['pricing', 'prices', 'pack-size', id] as const,
  history: (params: HistoryParams) => ['pricing', 'prices', 'history', params] as const,
  downloadSize: (filters: DownloadFilters) => ['pricing', 'prices', 'download', filters] as const,
  rules: ['pricing', 'rules'] as const,
  /** Apart from the list: never asked again behind an open question. */
  removal: (id: string, version: number) => ['pricing', 'rule-removal', id, version] as const,
  limits: ['pricing', 'limits'] as const,
  mrpRequests: ['pricing', 'mrp-requests'] as const,
  mrpRequestList: (status: string, page: number) =>
    ['pricing', 'mrp-requests', 'list', status, page] as const,
  mrpRequest: (id: string) => ['pricing', 'mrp-requests', 'detail', id] as const,
  fileLists: ['pricing', 'files', 'list'] as const,
  fileList: (page: number) => ['pricing', 'files', 'list', page] as const,
  /** Id or number, as in the address of the page. */
  file: (id: string) => ['pricing', 'files', 'file', id] as const,
  fileRows: (id: string, status: string, show: string, page: number) =>
    ['pricing', 'files', 'rows', id, status, show, page] as const
};
