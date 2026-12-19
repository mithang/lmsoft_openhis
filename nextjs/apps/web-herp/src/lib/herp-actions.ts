import type { HerpResultKind } from './herp-api';

/**
 * Allowlist action Herp.API (dot-146) — BFF chỉ gọi action khai tại đây,
 * GET cho đọc, POST cho ghi. Tên action khớp contract HerpController
 * (bọc 22 controller nghiệp vụ web .NET Herp gốc).
 */
export const HERP_READ_ACTIONS: Record<string, HerpResultKind> = {
  // Product / danh mục
  ProductList: 'paged', ProductInfo: 'row', ProductCode: 'any', CheckProductCode: 'any',
  ProductDetail: 'rows', ProductUnits: 'rows', ProductUnitList: 'rows', ProductByType: 'rows',
  TypeList: 'any', TypeInfo: 'row', TypeTree: 'rows',
  UnitList: 'paged', UnitSelect: 'rows', UnitInfo: 'row',
  CrkfsList: 'paged', CrkfsInfo: 'row',
  SfxmRelList: 'paged', SfxmRelInfo: 'row', SfdlList: 'rows', SfxmBySfdl: 'rows',
  // Supplier / Licence / Warehouse / Department
  SupplierList: 'paged', SupplierSelect: 'rows', SupplierInfo: 'row', SupplierContacts: 'rows',
  Producers: 'rows', Suppliers: 'rows',
  LicenceList: 'paged', LicenceInfo: 'row', LicenceTypeList: 'paged', LicenceTypeInfo: 'row',
  LicenceTypeSelect: 'rows', LicenceBelongedList: 'paged', LicenceBelongedInfo: 'row',
  LicenceBelongedSelect: 'rows', BelongedList: 'rows',
  WarehouseList: 'any', WarehouseInfo: 'row', WarehouseDeptTree: 'rows',
  WarehouseStaffTree: 'rows', WarehouseTypeTree: 'rows', SyncProductList: 'paged',
  KfWzUnit: 'any', UnitByProId: 'rows', BmWzLb: 'rows', WarehouseProducts: 'paged',
  DepartmentQuery: 'rows', CurrentUserDepartment: 'any',
  // Storage
  DeptStockList: 'rows', StockByWarehouse: 'rows', ProductJurisdiction: 'any',
  DeptStockPage: 'paged', StockByGys: 'rows', WarehouseStorage: 'paged',
  WarehouseStorageDetail: 'rows', ProductBatch: 'rows', StorageSupplierList: 'rows',
  ExpiredStorage: 'paged', GenerateRkdh: 'any', StorageIOMode: 'rows', NewCkdh: 'any',
  FphAndGys: 'rows', NewZjckdh: 'any', BrothersOrChildren: 'rows', NewNbthdh: 'any',
  ParentOrBrothers: 'rows', NewCkzksdh: 'any', DeptByKf: 'rows', NewKsSldh: 'any',
  // Bills / purchasing / delivery
  ApplyBillQuery: 'paged', ApplyBillQueryV2: 'paged', ApplyBillDetailBySldh: 'rows',
  ApplyBillDetail: 'rows', ReceiptMain: 'paged', ReceiptDetail: 'rows',
  CommonAuditState: 'any', CrkmxByDeliveryNo: 'rows', TemporaryCrkmx: 'rows',
  NewPlanBillNo: 'any', CheckTemporaryBill: 'any', PlanInfo: 'paged',
  AdoptPlanInfo: 'paged', AuditPlanInfo: 'paged', PlanDetail: 'rows',
  WaitingPlanDetail: 'rows', AdoptWaitingPlanInfo: 'paged',
  OrderInfo: 'paged', OrderDetailGroup: 'rows', OrderDetailNoCgdh: 'rows',
  TempOrderInfo: 'paged', CgOrderView: 'rows', CgOrderDetail: 'rows',
  InStorageDelivery: 'rows', OutStorageDelivery: 'rows',
  // Price / profit-loss / inventory / carry-over / PSI
  PriceApprovalList: 'paged', PriceHistory: 'paged', PriceProfitLoss: 'paged',
  CurrentUserKfList: 'rows', SyyyList: 'paged', SyyyInfo: 'row', LossReasonList: 'rows',
  LossProfitList: 'paged', GenerateLossDjh: 'any', ZrrList: 'rows',
  InventoryDates: 'any', InventoryQueryList: 'paged', InventoryQueryNoPc: 'paged',
  CarryLsjzDate: 'any', CarryJzJssjDate: 'any', LastCarryTime: 'any',
  CarryOverDetail: 'paged', PsiStatistics: 'paged',
  // Purchase / returned / home
  PurchaseGrid: 'paged', PurchaseById: 'row', PurchaseDetailById: 'rows',
  BillGrid: 'rows', DeliveryGrid: 'rows', PurchaseStore: 'rows', BillPayGrid: 'rows',
  LocationList: 'paged', LocationById: 'row', YyQuery: 'rows',
  ReturnedGrid: 'paged', ReturnedById: 'row', ReturnedDetailById: 'rows',
  PendingCount: 'any', NeedDeal: 'any', PsiByKf: 'any', RkCountByLx: 'any',
};

export const HERP_WRITE_ACTIONS: Record<string, HerpResultKind> = {
  ProductDelete: 'ack', ProductSubmit: 'ack', ProductUnitSubmit: 'ack', ProductUnitDelete: 'ack',
  TypeSubmit: 'ack', TypeDelete: 'ack', UnitSubmit: 'ack', UnitDelete: 'ack',
  CrkfsSubmit: 'ack', CrkfsDelete: 'ack', SfxmRelSubmit: 'ack', SfxmRelDelete: 'ack',
  SupplierSubmit: 'ack', SupplierDelete: 'ack', ContactSubmit: 'ack', ContactDelete: 'ack',
  LicenceSubmit: 'ack', LicenceDelete: 'ack', LicenceTypeSubmit: 'ack', LicenceTypeDelete: 'ack',
  LicenceBelongedSubmit: 'ack', LicenceBelongedDelete: 'ack',
  WarehouseSubmit: 'ack', WarehouseDelete: 'ack', ControlWz: 'ack', FreshWhWzRel: 'ack',
  UpdateKfWzUnit: 'ack', UpdateKcxxZt: 'ack',
  SaveInStorage: 'ack', TempInStorage: 'ack', SaveOutStorage: 'ack', SaveDirectDelivery: 'ack',
  SaveDeliveryOfReturn: 'ack', SaveDeliveryToDepartment: 'ack', SubmitDepartmentApply: 'ack',
  SubmitApplyOutStock: 'ack',
  ReceiptApproval: 'ack', UpdateReceiptFph: 'ack', BackToTemporary: 'ack', DeleteTemporaryCrkdj: 'ack',
  SubmitFillPlan: 'ack', AuditPlan: 'ack', CancelPlan: 'ack', SubmitPlan: 'ack',
  SubmitGeneratingOrder: 'ack', AuditOrder: 'ack', UpdateOrderFph: 'ack',
  SubmitPriceRequest: 'ack', PriceApproval: 'ack', PriceExecute: 'ack',
  SyyySubmit: 'ack', SyyyDelete: 'ack', LossProfitSubmit: 'ack',
  StartInventory: 'ack', SaveInventory: 'ack', CancelInventory: 'ack', EndInventory: 'ack',
  CarryOverProduct: 'ack',
  PurchaseDelete: 'ack', PurchaseState: 'ack', SubmitPurchase: 'ack',
  BillAccept: 'ack', DeliveryAccept: 'ack', BillPayAccept: 'ack',
  LocationSubmit: 'ack', LocationDelete: 'ack',
  ReturnedDelete: 'ack', ReturnedState: 'ack', SubmitReturned: 'ack',
};

/** Trường identity/envelope client không được khai (BFF tự truyền từ session). */
/** dot-285: khóa thường hóa chữ thường, so không phân biệt hoa-thường như
 * Sett/MRMS/OR/PDS (dot-244) — backend .NET bind JSON không phân biệt
 * hoa-thường nên `ORGANIZEID`/`USERCODE` lồng trong entity vẫn phải bỏ. */
export const HERP_FORBIDDEN_FIELDS = new Set([
  'appid', 'token', 'tokentype', 'timestamp',
  // dot-520 (carry dot-511): topOrganizeId cũng là identity org client
  // không được khai (server tự truyền từ session; giá trị server-side
  // trong herp-api không qua sanitize nên không bị ảnh hưởng).
  'organizeid', 'toporganizeid', 'usercode', 'rygh', 'username', 'deptcode', 'deptname',
  'staffid',
]);

/** dot-520 (carry dot-511): đệ quy cả mảng lồng trong mảng
 * (`[[{OrganizeId}]]`) — trước đây chỉ object trực tiếp trong mảng mới
 * được lọc, identity lồng sâu hơn giữ nguyên. Mỗi cấp mảng vẫn giới hạn
 * 1000 phần tử; primitive giữ nguyên như hành vi cũ. */
function sanitizeHerpArray(arr: unknown[], key: string): unknown[] {
  if (arr.length > 1000) throw new Error(`Tham số ${key} quá nhiều phần tử`);
  return arr.map((item) => {
    if (Array.isArray(item)) return sanitizeHerpArray(item, key);
    if (item && typeof item === 'object') {
      return sanitizeHerpPayload(item as Record<string, unknown>);
    }
    return item;
  });
}

/** Lọc payload client: bỏ trường cấm, bỏ chuỗi rỗng cho trường ngày, giới hạn kích thước. */
export function sanitizeHerpPayload(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (HERP_FORBIDDEN_FIELDS.has(k.toLowerCase())) continue;
    if (v === undefined || v === null) continue;
    if (typeof v === 'string') {
      if (v.length > 200_000) throw new Error(`Tham số ${k} quá dài`);
      // Ngày rỗng bỏ khỏi payload: backend DateTime? binding '' fail (bài học dot-145).
      if (v === '' && /(sj|rq|time|date)$/i.test(k)) continue;
      out[k] = v;
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
    } else if (Array.isArray(v)) {
      // dot-183 + dot-520: entity trong mảng/object lồng (kể cả mảng
      // lồng mảng) cũng bỏ identity client khai.
      out[k] = sanitizeHerpArray(v, k);
    } else if (typeof v === 'object') {
      out[k] = sanitizeHerpPayload(v as Record<string, unknown>);
    }
  }
  return out;
}
