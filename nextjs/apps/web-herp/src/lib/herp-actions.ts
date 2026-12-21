import type { HerpResultKind } from './herp-api';
import { herpFallbackCellValue } from './herp-grid-fallback';
import { identityText, isNonFiniteText } from './identity-text';

/**
 * Allowlist action Herp.API (dot-146) — BFF chỉ gọi action khai tại đây,
 * GET cho đọc, POST cho ghi. Tên action khớp contract HerpController
 * (bọc 22 controller nghiệp vụ web .NET Herp gốc).
 */
// dot-2124: 9 action list con khai 'any' (z.unknown passthrough) du
// spec .NET tra List<VO>/mang object: TypeList/WarehouseList
// TreeGridJson JArray (TreeModels.cs), CurrentUserDepartment
// IList<SysDepartmentVEntity>, CommonAuditState object[] {id,text},
// InventoryDates List<VInventoryDateDropDownEntity>, CarryLsjzDate/
// CarryJzJssjDate List<SelectVo>, PsiByKf MonthlySummaryDTO[3],
// RkCountByLx List<ClassificationStatisticsEntity> — doi 'rows'
// (HerpRowsSchema dot-2114 loc dong rac, non-array fail-closed thay
// crash render KiemKeClient r.pdId/luoi cay). KfWzUnit FindEntity
// don/null -> 'row' nhu ProductInfo.
// dot-2126: 15 action 'any' con lai doi chieu truc tiep HerpController*
// deu tra anonymous object don (ProductCode {productCode},
// CheckProductCode {exists,id}, ProductJurisdiction Ok {message},
// GenerateRkdh/New*/GenerateLossDjh/NewPlanBillNo {pdh/cgdh/djh},
// CheckTemporaryBill {message,entity}, LastCarryTime {message,jzsj},
// PendingCount NeedDealCountVO, NeedDeal {html}) — khong scalar nao,
// 'any' passthrough cho mang/scalar rac lot crash client doc .pdh/
// .message. Doi 'row' (HerpRowSchema.nullable, object giu nguyen,
// rac fail-closed); kind 'any' go han khoi HerpResultKind.
export const HERP_READ_ACTIONS: Record<string, HerpResultKind> = {
  // Product / danh mục
  ProductList: 'paged', ProductInfo: 'row', ProductCode: 'row', CheckProductCode: 'row',
  ProductDetail: 'rows', ProductUnits: 'rows', ProductUnitList: 'rows', ProductByType: 'rows',
  TypeList: 'rows', TypeInfo: 'row', TypeTree: 'rows',
  UnitList: 'paged', UnitSelect: 'rows', UnitInfo: 'row',
  CrkfsList: 'paged', CrkfsInfo: 'row',
  SfxmRelList: 'paged', SfxmRelInfo: 'row', SfdlList: 'rows', SfxmBySfdl: 'rows',
  // Supplier / Licence / Warehouse / Department
  SupplierList: 'paged', SupplierSelect: 'rows', SupplierInfo: 'row', SupplierContacts: 'rows',
  Producers: 'rows', Suppliers: 'rows',
  LicenceList: 'paged', LicenceInfo: 'row', LicenceTypeList: 'paged', LicenceTypeInfo: 'row',
  LicenceTypeSelect: 'rows', LicenceBelongedList: 'paged', LicenceBelongedInfo: 'row',
  LicenceBelongedSelect: 'rows', BelongedList: 'rows',
  WarehouseList: 'rows', WarehouseInfo: 'row', WarehouseDeptTree: 'rows',
  WarehouseStaffTree: 'rows', WarehouseTypeTree: 'rows', SyncProductList: 'paged',
  KfWzUnit: 'row', UnitByProId: 'rows', BmWzLb: 'rows', WarehouseProducts: 'paged',
  DepartmentQuery: 'rows', CurrentUserDepartment: 'rows',
  // Storage
  DeptStockList: 'rows', StockByWarehouse: 'rows', ProductJurisdiction: 'row',
  DeptStockPage: 'paged', StockByGys: 'rows', WarehouseStorage: 'paged',
  WarehouseStorageDetail: 'rows', ProductBatch: 'rows', StorageSupplierList: 'rows',
  ExpiredStorage: 'paged', GenerateRkdh: 'row', StorageIOMode: 'rows', NewCkdh: 'row',
  FphAndGys: 'rows', NewZjckdh: 'row', BrothersOrChildren: 'rows', NewNbthdh: 'row',
  ParentOrBrothers: 'rows', NewCkzksdh: 'row', DeptByKf: 'rows', NewKsSldh: 'row',
  // Bills / purchasing / delivery
  ApplyBillQuery: 'paged', ApplyBillQueryV2: 'paged', ApplyBillDetailBySldh: 'rows',
  ApplyBillDetail: 'rows', ReceiptMain: 'paged', ReceiptDetail: 'rows',
  CommonAuditState: 'rows', CrkmxByDeliveryNo: 'rows', TemporaryCrkmx: 'rows',
  NewPlanBillNo: 'row', CheckTemporaryBill: 'row', PlanInfo: 'paged',
  AdoptPlanInfo: 'paged', AuditPlanInfo: 'paged', PlanDetail: 'rows',
  WaitingPlanDetail: 'rows', AdoptWaitingPlanInfo: 'paged',
  OrderInfo: 'paged', OrderDetailGroup: 'rows', OrderDetailNoCgdh: 'rows',
  TempOrderInfo: 'paged', CgOrderView: 'rows', CgOrderDetail: 'rows',
  InStorageDelivery: 'rows', OutStorageDelivery: 'rows',
  // Price / profit-loss / inventory / carry-over / PSI
  PriceApprovalList: 'paged', PriceHistory: 'paged', PriceProfitLoss: 'paged',
  CurrentUserKfList: 'rows', SyyyList: 'paged', SyyyInfo: 'row', LossReasonList: 'rows',
  LossProfitList: 'paged', GenerateLossDjh: 'row', ZrrList: 'rows',
  InventoryDates: 'rows', InventoryQueryList: 'paged', InventoryQueryNoPc: 'paged',
  CarryLsjzDate: 'rows', CarryJzJssjDate: 'rows', LastCarryTime: 'row',
  CarryOverDetail: 'paged', PsiStatistics: 'paged',
  // Purchase / returned / home
  PurchaseGrid: 'paged', PurchaseById: 'row', PurchaseDetailById: 'rows',
  BillGrid: 'rows', DeliveryGrid: 'rows', PurchaseStore: 'rows', BillPayGrid: 'rows',
  LocationList: 'paged', LocationById: 'row', YyQuery: 'rows',
  ReturnedGrid: 'paged', ReturnedById: 'row', ReturnedDetailById: 'rows',
  PendingCount: 'row', NeedDeal: 'row', PsiByKf: 'rows', RkCountByLx: 'rows',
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

/**
 * dot-2094 (verify89 residual verify88): số echo từ dòng/ô tìm kiếm
 * cho numberParams (djId long, djlx int — BillApprovalDTO; PSL
 * decimal — PurchaseDeliveryVO) mà là chuỗi thì phải thập phân
 * thuần như scalarNumber mrqc dot-2091: Number() trần nhận
 * "0x10"->16/"1e2"->100/"+5"/".5"/"5." thành duyệt/nghiệm thu
 * phiếu giả. Số JSON hữu hạn giữ nguyên; bool/mảng/object đã bị
 * garbageRowValue chặn trước.
 */
function isStrictDecimalText(s: string): boolean {
  const t = s.trim();
  // dot-2121 (partial-fix76): PSL decimal (PurchaseYY131.cs/
  // PurchaseDeliveryVO.cs) chuỗi cực dài/cực chính xác qua finite
  // rồi Number() ở HerpViews mất chính xác double/vượt
  // decimal.MaxValue thành số lượng nghiệm thu giả — chặn
  // decimal-max/precision như form chính dot-2098, giữ âm/lẻ.
  return /^-?\d+(\.\d+)?$/.test(t)
    && herpNumberFieldErrorKind(false, t, true) === null;
}

/**
 * dot-2094: ô promptFields number (YSTGS/YSBGS/FPHSZJE decimal,
 * PurchaseYY131/132) gõ qua window.prompt text như ô text gốc
 * DeliveryForm/BillForm — Number() trần nhận "0x10"->16/"1e2"->100
 * mà binder decimal gốc từ chối. Chỉ thập phân thường; giữ
 * "+5"/".5"/"5."/"-5" binder gốc nhận, không thêm luật không âm
 * (gốc DataValidate chỉ bắt buộc non-empty).
 */
export function isHerpPromptDecimalText(value: string): boolean {
  const t = value.trim();
  // dot-2121 (partial-fix76): YSTGS/YSBGS (PurchaseYY131.cs) +
  // FPHSZJE (PurchaseYY132/133.cs) đều decimal — chuỗi 29 chữ số
  // qua finite rồi Number() mất chính xác/vượt decimal.MaxValue
  // ghi số lượng/tiền hóa đơn sai lặng lẽ. Chặn decimal-max/
  // precision như form chính dot-2098; scientific vẫn chặn bởi
  // regex trên, âm vẫn giữ (allowNegative).
  return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t)
    && herpNumberFieldErrorKind(false, t, true) === null;
}

/**
 * dot-2098 (partial-fix53): form chính HerpViews + form chi tiết
 * còn guard Number() trần — echo "0x10"->16 thành px/zhyz giả,
 * giá jj/lsj/zfbl decimal gõ 1e29 (chuỗi chữ số) qua finite rồi
 * JSON number xuống bind decimal gốc tràn mờ, nhiều chữ số mất
 * chính xác double ghi sai lặng lẽ. Mẫu pdsNumberFieldErrorKind
 * dot-2095: integer=int32, còn lại decimal-max/precision;
 * 1e2=100/5.0=5 ô type=number là giá trị thật, giữ. allowNegative
 * cho zhyz chi tiết (guard cũ chỉ đòi nguyên, không thêm luật âm).
 */
const HERP_DECIMAL_RE = /^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?$/;
const HERP_DECIMAL_MAX_NUMBER = Number('79228162514264337593543950335');

function normalizeHerpDecimal(value: string): string | null {
  const m = HERP_DECIMAL_RE.exec(value.trim());
  if (!m) return null;
  const [, sign, mantissa, expPart] = m;
  const dot = mantissa.indexOf('.');
  const intPart = dot === -1 ? mantissa : mantissa.slice(0, dot);
  const fracPart = dot === -1 ? '' : mantissa.slice(dot + 1);
  let digits = (intPart + fracPart).replace(/^0+/, '');
  if (digits === '') return '0';
  let exp10 = (expPart ? Number(expPart) : 0) - fracPart.length;
  const trimmed = digits.replace(/0+$/, '');
  exp10 += digits.length - trimmed.length;
  digits = trimmed;
  return `${sign === '-' ? '-' : '+'}:${digits}:${exp10}`;
}

export type HerpNumberFieldErrorKind =
  | 'nonnegative' | 'integer' | 'int32' | 'decimal-max' | 'precision';

export function herpNumberFieldErrorKind(
  integer: boolean | undefined,
  value: string,
  allowNegative = false,
): HerpNumberFieldErrorKind | null {
  const v = value.trim();
  if (v === '') return null;
  if (!HERP_DECIMAL_RE.test(v)) return 'nonnegative';
  const n = Number(v);
  if (!Number.isFinite(n) || (!allowNegative && n < 0)) return 'nonnegative';
  if (integer) {
    if (!Number.isInteger(n)) return 'integer';
    if (n > 2147483647 || n < -2147483648) return 'int32';
    return null;
  }
  if (Math.abs(n) >= HERP_DECIMAL_MAX_NUMBER) return 'decimal-max';
  const typed = normalizeHerpDecimal(v);
  const sent = normalizeHerpDecimal(String(n));
  if (typed === null || sent === null || sent !== typed) return 'precision';
  return null;
}

/** Khai báo param thao tác dòng HerpViews (cấu trúc tối thiểu để guard). */
export interface HerpRowActionParamSpec {
  params?: Record<string, string>;
  numberParams?: string[];
  // dot-2114 opt-in: param nguyên dương (djId long/djlx int
  // BillApprovalDTO) — xem herpRowActionHasGarbageParam.
  positiveIntegerParams?: string[];
  paramsFromSearch?: Record<string, string>;
  paramsFromSearchOptional?: Record<string, string>;
  nestedParams?: {
    key: string;
    params: Record<string, string>;
    numberParams?: string[];
    positiveIntegerParams?: string[];
  };
}

/**
 * dot-2061 (verify57, residual verify56): param thao tác dòng lấy từ
 * dòng/ô tìm kiếm mà giá trị gốc là bool/object/mảng/số không hữu
 * hạn/chuỗi 'Infinity'/'NaN' thì fmt dot-2057 biến thành '—' (chuỗi
 * param ghi id '—') hoặc Number('—')=NaN (POST thành null bị
 * sanitize bỏ, GET thành 'NaN'); numberParam trống/không phải số
 * thành 0/NaN ghi nhầm bản ghi 0. Chặn trước confirm/prompt/POST
 * như mẫu base-web dot-2054. Param chuỗi trống thường (vd FPH chưa
 * có) và literal '=...' cấu hình giữ nguyên contract cũ.
 */
export function herpRowActionHasGarbageParam(
  spec: HerpRowActionParamSpec,
  row: Record<string, unknown> | undefined,
  search: Record<string, string>,
): boolean {
  const garbageRowValue = (v: unknown): boolean =>
    typeof v === 'boolean'
    || (typeof v === 'object' && v !== null)
    || (typeof v === 'number' && !Number.isFinite(v))
    || (typeof v === 'string' && isNonFiniteText(v));
  // dot-2114: numberParams dùng chung cho djId long/djlx int
  // (BillApprovalDTO.cs) và PSL decimal (PurchaseDeliveryVO.cs) nên
  // isStrictDecimalText cho '5.5'/0/-1/1e21 qua thành duyệt/xóa tạm
  // chứng từ giả hoặc bind long/int tràn mờ (Number('999...9') mất
  // chính xác). Param khai positiveIntegerParams phải nguyên dương
  // safe-integer như posInt buildApprovalPayload dot-2093; PSL
  // decimal không khai nên giữ nguyên.
  const isPositiveIntegerValue = (v: unknown): boolean => {
    if (typeof v === 'number') return Number.isSafeInteger(v) && v > 0;
    if (typeof v === 'string' && /^\d+$/.test(v.trim())) {
      const n = Number(v.trim());
      return Number.isSafeInteger(n) && n > 0;
    }
    return false;
  };
  const badRowParams = (
    params: Record<string, string> | undefined,
    numberParams: string[] | undefined,
    positiveIntegerParams: string[] | undefined,
  ): boolean => {
    if (!row) return false;
    for (const [param, src] of Object.entries(params ?? {})) {
      if (src.startsWith('=')) continue;
      const v = row[src];
      if (garbageRowValue(v)) return true;
      if (positiveIntegerParams?.includes(param)) {
        if (!isPositiveIntegerValue(v)) return true;
      } else if (numberParams?.includes(param)) {
        // dot-2094: chuỗi echo thập phân thuần, số JSON hữu hạn qua.
        if (typeof v === 'number') { if (!Number.isFinite(v)) return true; }
        else if (typeof v !== 'string' || !isStrictDecimalText(v)) return true;
      }
    }
    return false;
  };
  if (badRowParams(spec.params, spec.numberParams, spec.positiveIntegerParams)) return true;
  if (badRowParams(
    spec.nestedParams?.params,
    spec.nestedParams?.numberParams,
    spec.nestedParams?.positiveIntegerParams,
  )) return true;
  for (const [param, src] of Object.entries(spec.paramsFromSearch ?? {})) {
    const raw = (search[src] ?? '').trim();
    // Trống đã bị chặn riêng kèm nhãn ô ở HerpViews trước guard này.
    if (spec.positiveIntegerParams?.includes(param)) {
      if (raw !== '' && !isPositiveIntegerValue(raw)) return true;
    } else if (spec.numberParams?.includes(param) && raw !== '' && !isStrictDecimalText(raw)) return true;
  }
  for (const [param, src] of Object.entries(spec.paramsFromSearchOptional ?? {})) {
    const raw = (search[src] ?? '').trim();
    if (spec.positiveIntegerParams?.includes(param)) {
      if (raw !== '' && !isPositiveIntegerValue(raw)) return true;
    } else if (spec.numberParams?.includes(param) && raw !== '' && !isStrictDecimalText(raw)) return true;
  }
  return false;
}

/**
 * dot-2061: payload thao tác dòng đi GET (action đọc sinh số/ngày)
 * chỉ phẳng được chuỗi (nguyên văn, kể cả '') và số hữu hạn; bool/
 * null/object lồng (nestedParams)/mảng/NaN/Infinity bỏ khóa thay vì
 * String(...) thành 'true'/'[object Object]'/'NaN' gửi backend như
 * param thật. Khớp POST: NaN thành null rồi sanitize bỏ khóa.
 */
export function herpGetActionParams(
  payload: Record<string, unknown>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (typeof v === 'string') out[k] = v;
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = String(v);
  }
  return out;
}

/**
 * dot-1429: InventoryQueryList/NoPc + PsiStatistics nhận điều kiện lồng
 * dưới `param` (InventoryQueryRequest.param = InventorySearchDTO
 * {pdId,pdsj,keyWord,wzzt,lb,kcxs}; PsiStatisticsRequest.param =
 * PsiStatisticsDTO {ksjzsj,jsjzsj,wzzt,srm,dl,rate,noPSI}) — gửi phẳng
 * bị backend bỏ: kiem-ke param.pdId<=0 trả rows null (lưới luôn rỗng),
 * thong-ke lọc ngày/từ khóa không tác dụng. BFF nhận phẳng từ query rồi
 * bọc đúng contract như ReceiptMain (dot-160, giữ nguyên trong herp-bff).
 * warehouseId/page/rows ở HerpRequestBase/HerpPagedRequest, giữ phẳng
 * (dot-1540: warehouseId chọn từ CurrentUserKfList kfId/kfName như
 * ddlkfbm gốc PriceAdjustment, tự chọn kho đầu = kho hiện tại gốc).
 * pdId (long)/kcxs (int) ép số;
 * pdId không phải số dương thì bỏ khỏi param (backend pdId=0, rỗng
 * thật) thay vì gửi chuỗi/NaN làm hỏng binding long.
 */
const HERP_PARAM_WRAP: Record<
  string,
  { keys: string[]; numberKeys: string[]; dateEndKeys?: string[] }
> = {
  InventoryQueryList: {
    keys: ['pdId', 'pdsj', 'keyWord', 'wzzt', 'lb', 'kcxs'],
    numberKeys: ['pdId', 'kcxs'],
  },
  InventoryQueryNoPc: {
    keys: ['pdId', 'pdsj', 'keyWord', 'wzzt', 'lb', 'kcxs'],
    numberKeys: ['pdId', 'kcxs'],
  },
  PsiStatistics: {
    keys: ['ksjzsj', 'jsjzsj', 'wzzt', 'srm', 'dl', 'rate', 'noPSI'],
    numberKeys: [],
  },
  // dot-1540: LossProfitList nhận param LossAndProditSearchDTO
  // {startTime,endTime,syyy,inputCode,sybz} (getSearchPostData gốc
  // QueryProfitAndLoss) — trang cũ gửi kssj/jssj phẳng bị bỏ, param
  // null -> sybz '' + BETWEEN MinDate/MinDate nên lưới luôn rỗng.
  // endTime ô date yyyy-mm-dd -> cuối ngày (gốc txtEndDate là
  // datetime 'hôm nay HH:mm:ss', BETWEEN gồm cả ngày kết thúc).
  LossProfitList: {
    keys: ['startTime', 'endTime', 'syyy', 'inputCode', 'sybz'],
    numberKeys: [],
    dateEndKeys: ['endTime'],
  },
  // dot-1658: ReceiptMain điều kiện gốc CrkdjSearchParamDTO lồng
  // dưới `param` (trước bọc riêng trong herp-bff dot-160, chuyển
  // về đây để dùng chung dateEndKeys): SQL GetCrkdjMainList lọc
  // CreateTime BETWEEN @kssj AND @jssj, gốc txtEndDate là
  // datetime hôm nay+1/2 giờ (WdatePicker HH:mm:ss) nên ô date
  // yyyy-mm-dd gửi nguyên = 00:00 cắt mất chứng từ trong ngày
  // kết thúc — jssj ngày thuần -> cuối ngày như endTime lai-lo.
  ReceiptMain: {
    keys: ['shzt', 'kssj', 'jssj', 'fph', 'pdh', 'djlx', 'deliveryNo'],
    numberKeys: [],
    dateEndKeys: ['jssj'],
  },
};

export interface HerpSelectOption {
  value: string;
  label: string;
}

/**
 * dot-1431: map danh sách mốc gốc thành option select, value GIỮ NGUYÊN
 * VĂN (không trim/chuẩn hóa): pdId kiểm kê (GetPdsj/InventoryDates:
 * {pdId long, pdsj}) và mốc kết chuyển (GetlsjzDateTime/CarryLsjzDate +
 * CarryJzJssjDate: SelectVo {value,text} = jzsj 'yyyy-MM-dd HH:mm:ss')
 * phải khớp exact-match backend (qc/qm CONVERT(VARCHAR(19),jzsj,120)=
 * @kssj/@jssj) — ô date yyyy-mm-dd cũ không bao giờ khớp. Value '' giữ
 * lại (jsjzsj '' = 'Hiện tại', qm lấy tồn hiện tại; placeholder rỗng
 * khi chưa kết chuyển), chỉ bỏ dòng không phải object/thiếu khóa value
 * hoặc value null. Trùng value giữ dòng đầu (CarryJzJssjDate chèn
 * ''/'Hiện tại' trước placeholder '' của GetlsjzDateTime khi rỗng).
 * Dữ liệu không phải mảng -> [] (không bịa option).
 * dot-1755: khóa value/text tra qua herpFallbackCellValue như ô
 * lưới dot-1731/1748 — dòng chỉ mang biến thể casing (PDID/PDSJ,
 * VALUE/TEXT) trước bị bỏ option/nhãn rơi về value; exact thắng,
 * exact null tường minh vẫn bỏ dòng, value '' biến thể vẫn giữ,
 * giá trị option nguyên văn không chuẩn hóa.
 */
export function mapHerpSelectOptions(
  data: unknown,
  valueKey: string,
  textKey: string,
): HerpSelectOption[] {
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const out: HerpSelectOption[] = [];
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const r = row as Record<string, unknown>;
    const rawValue = herpFallbackCellValue(r, valueKey);
    // dot-2071: value chỉ chuỗi nguyên văn (kể cả '') + số hữu hạn
    // (pdId long) — mảng ['42']/bool/object/Infinity trước đây qua
    // String(rawValue) thành option '42'/'true'/'[object Object]'
    // chọn rồi gửi backend như mã thật. Nhãn rác lùi value như
    // thiếu nhãn, không hiện '[object Object]'/'true' thô.
    const value =
      typeof rawValue === 'string'
        ? rawValue
        : typeof rawValue === 'number' && Number.isFinite(rawValue)
          ? String(rawValue)
          : null;
    if (value === null) continue;
    if (seen.has(value)) continue;
    seen.add(value);
    const rawLabel = herpFallbackCellValue(r, textKey);
    const label =
      typeof rawLabel === 'string'
        ? rawLabel
        : typeof rawLabel === 'number' && Number.isFinite(rawLabel)
          ? String(rawLabel)
          : value;
    out.push({ value, label });
  }
  return out;
}

/**
 * dot-1645: đối chiếu giá trị select đang giữ với danh sách
 * option vừa nạp lại (bindSelect gốc nạp tươi mỗi lần mở Form:
 * giá trị không còn trong danh sách thì ô hiện trống, Submit
 * lấy '' và câu chặn bắt buộc chạy). Trả updates để áp vào
 * state của ô: giá trị đã bị xóa/ngừng dùng -> xóa trắng kèm
 * derivedTextField (unitName/sfdlmc... không gửi tên ma);
 * giá trị còn -> chỉ làm mới derivedTextField theo nhãn mới
 * (đơn vị vừa đổi tên thì unitName gửi kèm không còn tên cũ,
 * backend ưu tiên unitName gửi lên). Giá trị rỗng -> không đụng.
 */
export function reconcileHerpSelectValue(
  name: string,
  current: string,
  options: HerpSelectOption[],
  derivedTextField?: string,
  currentDerived?: string,
): Record<string, string> {
  if (!current) return {};
  const found = options.find((o) => o.value === current);
  if (!found) {
    return {
      [name]: '',
      ...(derivedTextField ? { [derivedTextField]: '' } : {}),
    };
  }
  if (derivedTextField && currentDerived !== found.label) {
    return { [derivedTextField]: found.label };
  }
  return {};
}

/**
 * dot-1761: giá trị select lấy từ ack ghi lồng nhau (StartInventory
 * Herp.API trả {message, inventory:{pdId,pdsj}|null} — gốc
 * InventoryAction prepend option pdId/pdsj rồi trigger change +
 * btn_search; inventory null khi đang treo phiếu chưa kết thúc thì
 * gốc giữ nguyên ddlRQ). BFF ack chuẩn hóa {result:{...}}. Khóa
 * ackKey/valueKey tra exact như payload/id, không case-fold: biến
 * thể casing không tự thành id gửi đi. Chỉ số/chuỗi không rỗng mới
 * nhận, còn lại null (không bịa giá trị).
 */
export function herpAckNestedSelectValue(
  data: unknown,
  ackKey: string,
  valueKey: string,
): string | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const result = (data as Record<string, unknown>).result;
  if (!result || typeof result !== 'object' || Array.isArray(result)) return null;
  const nested = (result as Record<string, unknown>)[ackKey];
  if (!nested || typeof nested !== 'object' || Array.isArray(nested)) return null;
  const raw = (nested as Record<string, unknown>)[valueKey];
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  if (typeof raw === 'string' && raw.trim() !== '') return raw;
  return null;
}

/**
 * dot-1761: chọn lại giá trị select tìm kiếm sau khi nạp lại option
 * (GetPdsj gốc sau Start/Cancel/EndInventory + btn_search). Ack có
 * giá trị (phiếu kiểm kê vừa bắt đầu) thì chọn đúng giá trị đó kể
 * cả khi danh sách nạp lại chưa kịp chứa (gốc prepend option);
 * không ack thì giữ giá trị hiện tại còn trong danh sách (Start
 * treo phiếu/End phiếu còn trong GetPdsj), giá trị đã biến mất
 * (Cancel phiếu đang chọn) thì chọn option đầu như bindSelect gốc,
 * danh sách rỗng thì '' thật.
 */
export function herpRefreshedSelectValue(
  current: string,
  options: HerpSelectOption[],
  ackValue: string | null,
): string {
  if (ackValue) return ackValue;
  if (current && options.some((o) => o.value === current)) return current;
  return options[0]?.value ?? '';
}

/**
 * dot-1777: optionsError là một câu chung liệt kê nhãn các select
 * nạp lỗi ("Không tải được danh sách A, B từ hệ thống gốc, vui
 * lòng thử lại sau"). Trước đây chỉ đường refresh kiểm kê
 * (dot-1769, khớp nguyên văn một nhãn) tự xóa khi nạp lại thành
 * công; nạp đầu/phụ thuộc/reload-all thành công vẫn để câu lỗi cũ
 * hiện mãi dù danh sách đã tươi, người dùng tưởng hệ thống gốc
 * vẫn lỗi. Helper này gỡ đúng nhãn vừa nạp thành công khỏi câu
 * cũ, giữ nguyên lỗi của field chưa nạp lại và mọi thông báo
 * không đúng mẫu. Khớp nhãn nguyên văn theo biên ", " nên nhãn
 * chứa dấu phẩy (vd "Kiểu mẫu, quy cách") không bị cắt vụn và
 * nhãn con (vd "Kho") không xóa oan nhãn dài ("Kho dược").
 * Nhãn trùng (search/form cùng nhãn) gỡ một lần xuất hiện cho
 * mỗi lần nạp thành công. Hết nhãn thì '' thật.
 */
export function herpClearOptionsError(
  prev: string,
  succeededLabels: string[],
): string {
  const prefix = 'Không tải được danh sách ';
  const suffix = ' từ hệ thống gốc, vui lòng thử lại sau';
  if (!prev.startsWith(prefix) || !prev.endsWith(suffix)) return prev;
  let middle = prev.slice(prefix.length, prev.length - suffix.length);
  for (const label of succeededLabels) {
    if (!label || !middle) continue;
    if (middle === label) middle = '';
    else if (middle.startsWith(`${label}, `)) {
      middle = middle.slice(label.length + 2);
    } else if (middle.endsWith(`, ${label}`)) {
      middle = middle.slice(0, -(label.length + 2));
    } else if (middle.includes(`, ${label}, `)) {
      middle = middle.replace(`, ${label}, `, ', ');
    }
  }
  return middle ? `${prefix}${middle}${suffix}` : '';
}

/**
 * dot-1789: kết quả nạp select bị rejected không mang seq theo
 * (Promise.allSettled chỉ trả reason), nên các đường nạp trước
 * đây chỉ chống race cho nhánh fulfilled — nạp cũ về muộn mà
 * lỗi vẫn ghi đè optionsError (và ở dependent còn xóa trắng giá
 * trị con vừa nạp tươi của lần đổi cha sau). Helper này quyết
 * định một lần nạp có còn là lần mới nhất của field không: chỉ
 * seq khớp đúng seq hiện tại mới được báo lỗi/xóa giá trị; seq
 * thiếu (chưa gán) hoặc đã bị lần nạp sau vượt qua thì bỏ qua.
 */
export function herpOptionsSeqIsCurrent(
  seq: number | undefined,
  currentSeq: number | undefined,
): boolean {
  return seq != null && seq === currentSeq;
}

/**
 * dot-1809 (fix-forward verify dot-1789 mục 1): reload-all ghi
 * nhãn lỗi/thành công ở batch independent nhưng chỉ ghi
 * optionsError cuối sau khi chờ batch dependent — đợt nạp lại
 * khác kết thúc xen giữa thì nhãn cũ của đợt trước vẫn ghi đè
 * (lỗi ma, hoặc gỡ oan lỗi tươi). Nhãn vì vậy lưu kèm
 * optionsKey + seq của lần nạp, và ngay trước ghi cuối chỉ giữ
 * nhãn còn là lần nạp mới nhất của field đó.
 */
export interface HerpOptionsLabelEntry {
  label: string;
  optionsKey: string;
  seq: number | undefined;
}

export function herpCurrentOptionsLabels(
  entries: HerpOptionsLabelEntry[],
  currentSeqs: Record<string, number | undefined>,
): string[] {
  return entries
    .filter((e) => herpOptionsSeqIsCurrent(e.seq, currentSeqs[e.optionsKey]))
    .map((e) => e.label);
}

/**
 * dot-1467: YyQuery nhận điều kiện lồng dưới `main`
 * (YyQueryRequest {yy, main:JObject}, controller deserialize vào
 * PurchaseMainYY* theo yy) — gửi phẳng qybm như trang cũ bị backend
 * bỏ, main rỗng. BFF nhận phẳng từ query rồi bọc đúng contract,
 * whitelist trường main của đúng mã YY (getPostData gốc, bỏ cursor
 * *CXTJ backend YyLoop tự phân trang và DDBH '' cố định của YY151).
 * Ngày QSRQ/JZRQ bỏ '-' thành yyyyMMdd như gốc. qybm thường (client
 * cũ) map sang QYBM khi mã đó có trường này. Mã lạ giữ nguyên để
 * backend trả lỗi rõ "không được hỗ trợ".
 */
const HERP_YY_MAIN_KEYS: Record<string, string[]> = {
  '151': ['QSRQ', 'JZRQ', 'QYBM', 'DDLX', 'CGLX', 'DJTXF', 'DDMXBH', 'CGFS'],
  '152': ['QSRQ', 'JZRQ', 'QYBM', 'DJTXF', 'THMXBH', 'THDBH', 'CGFS'],
  '154': ['QSRQ', 'JZRQ', 'QYBM', 'PSDH'],
  '155': ['PSDBH'],
  '157': ['QSRQ', 'JZRQ', 'QYBM', 'FPDM', 'FPH'],
  '158': ['FPBH'],
  '159': ['DDBH'],
  '160': ['QSRQ', 'JZRQ', 'FPDM', 'FPH'],
  '161': ['PSDBH'],
  '162': ['THDBH'],
  '164': ['QYBM', 'QYMC'],
};

function wrapYyQueryPayload(payload: Record<string, unknown>): Record<string, unknown> {
  // dot-2065: main chỉ object thuần mới là đã bọc — mảng/chuỗi/bool
  // từng qua `if (payload.main)` gửi nguyên xuống backend; yy qua
  // identityText — mảng ['151']/bool/object/Infinity không thành mã
  // YY giả (String(['151']) === '151'), số hữu hạn 151 giữ.
  if (payload.main && typeof payload.main === 'object' && !Array.isArray(payload.main)) {
    return payload;
  }
  const yy = identityText(payload.yy).toUpperCase().replace('YY', '');
  const keys = HERP_YY_MAIN_KEYS[yy];
  if (!keys) return payload;
  const main: Record<string, unknown> = {};
  for (const k of keys) {
    let v = payload[k];
    // QYBM rác (object/mảng/bool/'Infinity'/trắng) lùi qybm thật phía sau.
    if (k === 'QYBM' && identityText(v) === '') v = payload.qybm;
    if (v === undefined || v === '') continue;
    // Trường main là mã/ngày/tên chuỗi (số hữu hạn giữ nguyên kiểu):
    // bool/object/mảng/NaN/Infinity/chuỗi 'Infinity'/'NaN' bỏ như
    // thiếu, không gửi '[object Object]'/'true' làm điều kiện lọc giả.
    // Chuỗi thật giữ nguyên văn (khoảng trắng QYMC có nghĩa).
    if (typeof v === 'string') {
      if (isNonFiniteText(v)) continue;
      main[k] = k === 'QSRQ' || k === 'JZRQ' ? v.replaceAll('-', '') : v;
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      main[k] = v;
    }
  }
  const cursorKeys = [
    'DDMXBHCXTJ', 'THMXBHCXTJ', 'PSDBHCXTJ', 'PSMXBHCXTJ',
    'FPBHCXTJ', 'FPMXBHCXTJ', 'QYBMCXTJ',
  ];
  for (const k of new Set([...Object.values(HERP_YY_MAIN_KEYS).flat(), ...cursorKeys, 'qybm'])) {
    delete payload[k];
  }
  delete payload.main;
  if (Object.keys(main).length) payload.main = main;
  return payload;
}

/**
 * dot-1524: BillPayGrid nhận điều kiện lồng dưới `main`
 * (BillPayGridRequest.main = PurchaseMainYY157) — gửi qybm phẳng
 * như trang cũ bị backend bỏ, main rỗng. BFF nhận phẳng từ query
 * (qybm=py selector dot-1493 + QSRQ/JZRQ ô ngày) rồi bọc đúng
 * getPostData gốc BillPay.cshtml: {QSRQ,JZRQ,QYBM,FPDM:' ',FPH:' ',
 * FPBHCXTJ:' '}, ngày bỏ '-' thành yyyyMMdd như gốc. FPDM/FPH/
 * FPBHCXTJ cố định ' ' gốc — client khai khác cũng ghi đè. Thiếu
 * ngày/mã giữ khóa '' như gốc luôn gửi đủ khóa (DTO
 * ConvertEmptyStringToNull=false), không bịa ngày ở BFF.
 */
function wrapBillPayGridPayload(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  // dot-2066 (mẫu wrapYyQueryPayload dot-2065): main chỉ object
  // thuần mới là đã bọc — mảng/chuỗi/bool/Infinity từng qua
  // `if (payload.main)` gửi nguyên xuống backend; qybm qua
  // identityText (mảng ['CTA']/bool/object/'Infinity' không thành
  // mã giả, qybm rác lùi QYBM thật, số hữu hạn giữ); ngày chuỗi
  // 'Infinity'/'NaN' bỏ thành '' như thiếu thay gửi nguyên văn.
  if (payload.main && typeof payload.main === 'object' && !Array.isArray(payload.main)) {
    return payload;
  }
  const date = (v: unknown) => (
    typeof v === 'string' && !isNonFiniteText(v) ? v.replaceAll('-', '') : ''
  );
  const qybm = identityText(payload.qybm) || identityText(payload.QYBM);
  const main: Record<string, unknown> = {
    QSRQ: date(payload.QSRQ),
    JZRQ: date(payload.JZRQ),
    QYBM: qybm,
    FPDM: ' ',
    FPH: ' ',
    FPBHCXTJ: ' ',
  };
  for (const k of ['qybm', 'QYBM', 'QSRQ', 'JZRQ', 'FPDM', 'FPH', 'FPBHCXTJ']) {
    delete payload[k];
  }
  payload.main = main;
  return payload;
}

/**
 * dot-1663: PlanInfo/AuditPlanInfo/AdoptPlanInfo/
 * AdoptWaitingPlanInfo/OrderInfo/TempOrderInfo nhận kssj/jssj
 * PHẲNG (PlanInfoRequest/OrderInfoRequest), SQL CreateTime/
 * LastModifyTime BETWEEN @kssj AND @jssj — gốc jssj là datetime
 * hôm nay+2 giờ nên ô date yyyy-mm-dd gửi nguyên = 00:00 cắt
 * mất phiếu trong ngày kết thúc; ngày thuần -> cuối ngày như
 * ReceiptMain dot-1658, datetime giữ nguyên, kiểu khác không
 * đụng (fail-closed). ReturnedGrid/PurchaseGrid KHÔNG ở đây:
 * SQL tự @jssj+' 23:59:59', thêm cuối ngày sẽ hỏng chuỗi.
 */
const HERP_FLAT_DATE_END_ACTIONS = new Set([
  'PlanInfo', 'AuditPlanInfo', 'AdoptPlanInfo',
  'AdoptWaitingPlanInfo', 'OrderInfo', 'TempOrderInfo',
  // dot-1672: ApplyBillQuery/V2 kssj/jssj phẳng, SQL
  // SelectApplyBillInfo CreateTime BETWEEN @kssj AND @jssj,
  // gốc endTime là datetime hôm nay+1 giờ (ApplyOutStock).
  'ApplyBillQuery', 'ApplyBillQueryV2',
]);

export function wrapHerpParamPayload(
  action: string,
  payload: Record<string, unknown>,
): Record<string, unknown> {
  if (action === 'YyQuery') return wrapYyQueryPayload(payload);
  if (action === 'BillPayGrid') return wrapBillPayGridPayload(payload);
  if (
    HERP_FLAT_DATE_END_ACTIONS.has(action)
    && typeof payload.jssj === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(payload.jssj)
  ) {
    payload.jssj = `${payload.jssj}T23:59:59`;
    return payload;
  }
  const spec = HERP_PARAM_WRAP[action];
  if (!spec) return payload;
  if (payload.param) {
    // dot-1672 (residual verify dot-1658): client tự bọc param
    // vẫn cộng cuối ngày cho dateEndKeys ngày thuần trong param
    // (không bọc lồng lần hai, không gộp khóa phẳng); param
    // không phải object thuần/datetime/kiểu lạ giữ nguyên.
    const nested = payload.param;
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      const p = nested as Record<string, unknown>;
      for (const k of spec.dateEndKeys ?? []) {
        const v = p[k];
        if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
          p[k] = `${v}T23:59:59`;
        }
      }
    }
    return payload;
  }
  const param: Record<string, unknown> = {};
  for (const k of spec.keys) {
    const v = payload[k];
    delete payload[k];
    if (v === undefined || v === '') continue;
    if (spec.numberKeys.includes(k)) {
      const n = Number(v);
      if (!Number.isFinite(n)) continue;
      if (k === 'pdId' && n <= 0) continue;
      param[k] = Math.trunc(n);
    } else if (
      spec.dateEndKeys?.includes(k)
      && typeof v === 'string'
      && /^\d{4}-\d{2}-\d{2}$/.test(v)
    ) {
      param[k] = `${v}T23:59:59`;
    } else {
      param[k] = v;
    }
  }
  if (Object.keys(param).length) payload.param = param;
  return payload;
}
