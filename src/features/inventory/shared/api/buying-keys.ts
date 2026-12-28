import type { ByStoreParams } from '../../batches/api/use-expiry-by-store';
import type { BatchListParams } from '../../batches/api/use-batch-list';
import type { ExpectedParams } from '../../inward/api/use-expected-deliveries';
import type { ReceiptListParams } from '../../inward/api/use-receipt-list';
import type { ProductsToOrderParams } from '../../purchase-orders/api/use-products-to-order';
import type { OrderListParams } from '../../purchase-orders/api/use-order-list';
import type { SupplierListParams } from '../../suppliers/api/use-supplier-list';

export const buyingKeys = {
  suppliers: ['inventory', 'suppliers'] as const,
  supplierList: (params: SupplierListParams) => ['inventory', 'suppliers', 'list', params] as const,
  supplier: (id: string) => ['inventory', 'suppliers', 'one', id] as const,
  /** Apart from the others: the form must not change while somebody types. */
  supplierForEdit: (id: string) => ['inventory', 'supplier-for-edit', id] as const,
  orders: ['inventory', 'purchase-orders'] as const,
  orderList: (params: OrderListParams) => ['inventory', 'purchase-orders', 'list', params] as const,
  /** Id or number, as in the address of the page. */
  order: (id: string) => ['inventory', 'purchase-orders', 'one', id] as const,
  orderForEdit: (id: string) => ['inventory', 'purchase-order-for-edit', id] as const,
  productsToOrder: (params: ProductsToOrderParams) =>
    ['inventory', 'products-to-order', params] as const,
  receipts: ['inventory', 'receipts'] as const,
  expected: (params: ExpectedParams) => ['inventory', 'receipts', 'expected', params] as const,
  receiptList: (params: ReceiptListParams) => ['inventory', 'receipts', 'list', params] as const,
  /** Apart from the lists: while somebody counts, only the counted line changes. */
  receipt: (id: string) => ['inventory', 'receipt', id] as const,
  /** Under "stock", so every change of pieces asks for them again. */
  batchList: (params: BatchListParams) => ['inventory', 'stock', 'expiry', params] as const,
  expiryByStore: (params: ByStoreParams) =>
    ['inventory', 'stock', 'expiry-by-store', params] as const
};
