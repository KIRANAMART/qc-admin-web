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

export type Supplier = Schemas['SupplierResource'];
export type SupplierDetail = Schemas['SupplierDetailResource'];
export type SupplyGroup = Schemas['SupplyGroup'];
export type SupplierBody = Schemas['SaveSupplierRequest'];
export type SupplierUpdate = Schemas['UpdateSupplierRequest'];

export type PurchaseOrder = Schemas['PurchaseOrderResource'];
export type PurchaseOrderDetail = Schemas['PurchaseOrderDetailResource'];
export type PurchaseOrderLine = Schemas['PurchaseOrderLineResource'];
export type PurchaseOrderStatus = Schemas['PurchaseOrderStatus'];
export type PurchaseOrderTab = Schemas['PurchaseOrderTab'];
export type ProductToOrder = Schemas['ProductToOrderResource'];
export type CreateOrderBody = Schemas['CreatePurchaseOrderRequest'];
export type UpdateOrderBody = Schemas['UpdatePurchaseOrderRequest'];
export type SendOrderBody = Schemas['SendPurchaseOrderRequest'];

export type ExpectedDelivery = Schemas['ExpectedDeliveryResource'];
export type GoodsReceipt = Schemas['GoodsReceiptResource'];
export type GoodsReceiptDetail = Schemas['GoodsReceiptDetailResource'];
export type GoodsReceiptLine = Schemas['GoodsReceiptLineResource'];
export type ReceiptStatus = Schemas['ReceiptStatus'];
export type RefuseReason = Schemas['RefuseReason'];
export type CountGoodsBody = Schemas['CountGoodsRequest'];
export type SaveInvoiceBody = Schemas['SaveInvoiceRequest'];

export type BatchTab = Schemas['BatchTab'];
export type CorrectBatchBody = Schemas['CorrectBatchRequest'];
export type StoreExpiry = Schemas['StoreExpiryResource'];

/** What the signed-in admin may do when buying and receiving goods (worked out on the server page). */
export interface BuyingAbilities {
  canViewSuppliers: boolean;
  /** Suppliers belong to a whole city, so staff of single stores never change them. */
  canAddSuppliers: boolean;
  canEditSuppliers: boolean;
  canDeleteSuppliers: boolean;
  /** Not only their own city. */
  allCities: boolean;
  canViewOrders: boolean;
  canCreateOrders: boolean;
  /** Change, send, cancel and close. */
  canEditOrders: boolean;
  canDeleteOrders: boolean;
  canApproveOrders: boolean;
  canViewReceipts: boolean;
  canReceive: boolean;
  canViewBatches: boolean;
  canCorrectBatches: boolean;
  canTakeOff: boolean;
  canSetPrices: boolean;
  canViewMovements: boolean;
  canViewLowStock: boolean;
}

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
  canOpenReceipts: boolean;
  /** One city or more: a level can be set for all its stores. */
  wholeCities: boolean;
  canViewCategories: boolean;
  canViewBrands: boolean;
}
