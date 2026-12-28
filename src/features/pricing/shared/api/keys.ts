import type { RateHistoryParams } from '../../commission/api/use-rate-history';
import type { VendorRatesParams } from '../../commission/api/use-vendor-rates';
import type { CodHistoryParams } from '../../cod/api/use-cod-history';
import type { CouponListParams } from '../../coupons/api/use-coupon-list';
import type { CouponReportParams } from '../../coupons/api/use-coupon-report';
import type { CouponUsesParams } from '../../coupons/api/use-coupon-uses';
import type { FeeHistoryParams } from '../../fees/api/use-fee-history';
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
    ['pricing', 'files', 'rows', id, status, show, page] as const,
  /** The fees of every place, and their history. */
  fees: ['pricing', 'fees'] as const,
  feePlaces: ['pricing', 'fees', 'places'] as const,
  feeHistory: (params: FeeHistoryParams) => ['pricing', 'fees', 'history', params] as const,
  cod: ['pricing', 'cod'] as const,
  codSettings: ['pricing', 'cod', 'settings'] as const,
  codHistory: (params: CodHistoryParams) => ['pricing', 'cod', 'history', params] as const,
  commission: ['pricing', 'commission'] as const,
  defaultRate: ['pricing', 'commission', 'default'] as const,
  vendorRates: (params: VendorRatesParams) =>
    ['pricing', 'commission', 'vendor-rates', params] as const,
  vendorRate: (vendorId: string) => ['pricing', 'commission', 'vendor-rate', vendorId] as const,
  rateHistory: (params: RateHistoryParams) => ['pricing', 'commission', 'history', params] as const,
  coupons: ['pricing', 'coupons'] as const,
  couponList: (params: CouponListParams) => ['pricing', 'coupons', 'list', params] as const,
  coupon: (id: string) => ['pricing', 'coupons', 'one', id] as const,
  couponHistory: (id: string, cursor?: string) =>
    ['pricing', 'coupons', 'history', id, cursor] as const,
  couponReport: (params: CouponReportParams) => ['pricing', 'coupons', 'report', params] as const,
  couponUses: (params: CouponUsesParams) => ['pricing', 'coupons', 'uses', params] as const,
  /** Apart from the others: never asked again behind an open form. */
  couponForEdit: (id: string) => ['pricing', 'coupon-for-edit', id] as const
};
