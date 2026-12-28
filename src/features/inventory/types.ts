import type { components } from '@kiranamart/api-admin';
import type { PriceStore } from '@/features/pricing/types';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
type Schemas = components['schemas'];

export type Store = PriceStore;

export type StockPackSize = Schemas['StockPackSizeResource'];
export type StockItem = Schemas['StockItemResource'];
export type StockItemDetail = Schemas['StockItemDetailResource'];
export type StockStatus = Schemas['StockStatus'];
export type StockFilter = Schemas['StockFilter'];
export type ReservedPieces = Schemas['ReservedPiecesResource'];
export type StockBatch = Schemas['StockBatchResource'];
export type SetLevelBody = Schemas['SetReorderLevelRequest'];
export type SetLevelsBody = Schemas['SetReorderLevelsRequest'];

export type Adjustment = Schemas['StockAdjustmentResource'];
export type AdjustmentDetail = Schemas['StockAdjustmentDetailResource'];
export type AdjustmentReason = Schemas['AdjustmentReason'];
export type AdjustmentStatus = Schemas['AdjustmentStatus'];
export type CreateAdjustmentBody = Schemas['CreateAdjustmentRequest'];

export type StockCount = Schemas['StockCountResource'];
export type CountLine = Schemas['StockCountLineResource'];
export type CountStatus = Schemas['CountStatus'];
export type CountScope = Schemas['CountScope'];
export type CountSize = Schemas['StockCountSizeResource'];
export type CountChoiceBody = Schemas['CountChoiceRequest'];
export type CountLineFilter = Schemas['CountLineFilter'];

export type LowStockLine = Schemas['LowStockResource'];
export type LowStockStatus = Schemas['LowStockStatus'];

export type Movement = Schemas['StockMovementResource'];
export type MovementType = Schemas['MovementType'];

/** What the signed-in admin may do with stock (worked out on the server page). */
export interface InventoryAbilities {
  canViewStock: boolean;
  /** Reorder levels, and "stop keeping it here". */
  canEditStock: boolean;
  canViewAdjustments: boolean;
  canAdjust: boolean;
  canApproveAdjustments: boolean;
  canViewCounts: boolean;
  canStartCounts: boolean;
  /** Type numbers, finish and cancel. */
  canCount: boolean;
  canApproveCounts: boolean;
  /** Only they may decide about their own work. */
  isSuperAdmin: boolean;
  canViewMovements: boolean;
  canViewBatches: boolean;
  canViewLowStock: boolean;
  /** Purchase orders from the low stock page. */
  canOrder: boolean;
  canOpenOrders: boolean;
  /** One city or more: a level can be set for all its stores. */
  wholeCities: boolean;
  canViewCategories: boolean;
  canViewBrands: boolean;
}
