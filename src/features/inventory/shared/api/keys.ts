import type { AdjustmentListParams } from '../../adjustments/api/use-adjustment-list';
import type { CountChoice } from '../../counts/api/use-count-size';
import type { CountLinesParams } from '../../counts/api/use-count-lines';
import type { CountListParams } from '../../counts/api/use-count-list';
import type { MovementListParams } from '../../ledger/api/use-movement-list';
import type { LowStockParams } from '../../low-stock/api/use-low-stock';
import type { StockListParams } from '../../stock/api/use-stock-list';

export const stockKeys = {
  all: ['inventory'] as const,
  /** Everything that shows how many pieces there are. */
  stock: ['inventory', 'stock'] as const,
  list: (params: StockListParams) => ['inventory', 'stock', 'list', params] as const,
  item: (id: string) => ['inventory', 'stock', 'item', id] as const,
  reserved: (id: string) => ['inventory', 'stock', 'reserved', id] as const,
  batches: (id: string) => ['inventory', 'stock', 'batches', id] as const,
  lowStock: (params: LowStockParams) => ['inventory', 'stock', 'low', params] as const,
  movements: (params: MovementListParams) => ['inventory', 'stock', 'movements', params] as const,
  movement: (id: string) => ['inventory', 'movement', id] as const,
  adjustments: ['inventory', 'adjustments'] as const,
  adjustmentList: (params: AdjustmentListParams) =>
    ['inventory', 'adjustments', 'list', params] as const,
  adjustment: (id: string) => ['inventory', 'adjustments', 'one', id] as const,
  counts: ['inventory', 'counts'] as const,
  countList: (params: CountListParams) => ['inventory', 'counts', 'list', params] as const,
  countSize: (choice: CountChoice) => ['inventory', 'counts', 'size', choice] as const,
  /** Id or number, as in the address of the page. */
  count: (id: string) => ['inventory', 'counts', 'one', id] as const,
  /** Apart from the others: a saved number must not ask for all lines again while somebody counts. */
  countLines: (params: CountLinesParams) => ['inventory', 'count-lines', params] as const,
  linesOfCounts: ['inventory', 'count-lines'] as const
};
