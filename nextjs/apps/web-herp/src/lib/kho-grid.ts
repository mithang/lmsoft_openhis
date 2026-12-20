import type { ChungTuColumn } from '@/lib/chung-tu';
import { herpVietnamParts } from '@/lib/herp-date';

/**
 * Cột tường minh nhóm kho còn lại (dot-1393) — thay cột tự suy
 * Object.keys tối đa 8 qua LABELS/fieldLabel (fallback 'Trường dữ
 * liệu', có thể lộ CreatorCode/zt/productId/pdmxId và cắt mất cột
 * nghiệp vụ phía sau) bằng colModel gốc .NET, đối chiếu từng
 * action Herp.API -> service/SQL -> VO:
 * - cap-phat: ApplyBillQueryV2 -> SelectApplyBillInfo (V2) ->
 *   VApplyBillInfoEntity; chi tiết ApplyBillDetailBySldh ->
 *   SelectApplyBillDetail -> VApplyBillDetailEntity; gốc
 *   BillManage/ApplyBill/Query.cshtml (2 lưới).
 * - het-han: ExpiredStorage -> SelectStorageDetail(isExpired) ->
 *   VProductStorageDetailEntity; gốc Storage/ExpiredStorageQuery.
 * - ket-chuyen: CarryOverDetail -> SelectCarryOverDetail ->
 *   VCarryOverDetailEntity; gốc StockCarryOver/Index.
 * - kiem-ke: InventoryQueryList -> QueryInventoryInfoList ->
 *   VInventoryInfoEntity; gốc StockInventory/InventoryQuery lưới
 *   gridKCInfo (có ph/pc/yxq — lưới NoPc là action khác).
 * - thong-ke: PsiStatistics -> GetPsiStatistics ->
 *   VPsiStatisticsEntity; gốc PSIStatistics/Index.
 * - ton-kho: WarehouseStorage -> GetProductStorage(paged) ->
 *   VProductStorageEntity; chi tiết WarehouseStorageDetail ->
 *   GetProductStorageDetail -> VProductStorageDetailEntity; gốc
 *   Storage/WarehouseStorageQuery (2 lưới).
 * Cột gốc hidden (productId, pdmxId, kcsl ket-chuyen, qclsze/qmlsze
 * thong-ke, lsj/bmdwmc/lsze/yxqStr ton-kho chính) không hiển thị;
 * CreatorCode/ckbmId/rkbmId (cap-phat) và zt (chi tiết ton-kho, gốc
 * icon toggle) cũng không hiện. yxqStr không khai: SQL tồn kho phân
 * trang không chọn cột này (chỉ có trong VO) nên khai sẽ là cột trống.
 * Nhãn bmdwmc gốc thong-ke 'Giá đơn vị' / chi tiết ton-kho 'Đơn vị
 * đơn giá' là dịch lệch của đơn vị định giá (field là tên đơn vị,
 * không phải giá) nên dùng 'Đơn vị định giá' như dieu-chinh-gia
 * dot-1381; ket-chuyen gốc 'Đơn vị' giữ nguyên.
 * Chỉ hiển thị: row gốc không đổi nên action/filter/detailParam/
 * idField/rowActions/payload giữ nguyên.
 */

/** EnumApplyProcess [Description] (EnumDB.cs), formatter ApplyBill/Query. */
export const APPLY_PROCESS_LABELS: Record<string, string> = {
  '1': 'Chờ xử lý',
  '2': 'Đã duyệt',
  '3': 'Không duyệt',
  '4': 'Đang giao',
  '5': 'Hoàn thành một phần',
  '6': 'Hoàn thành tất cả',
  '7': 'Từ chối nhận hàng',
};

/** EnumApplyType [Description] (EnumDB.cs), formatter ApplyBill/Query. */
export const APPLY_TYPE_LABELS: Record<string, string> = {
  '1': 'Khoa phòng lĩnh',
  '2': 'Kho lĩnh',
};

/** dot-1672: ddl applyProcess ApplyOutStock gốc chỉ lọc
 * AuditApproved/Distributing/PartialCompletion (2,4,5) + Tất cả;
 * applyProcesses cố định cùng tập — trước Next gửi 1..5 nên hiện
 * cả Chờ xử lý/Không duyệt mà gốc cấp phát không hiện. */
export const APPLY_OUT_STOCK_PROCESS_OPTIONS = ['2', '4', '5'].map(
  (value) => ({ value, label: APPLY_PROCESS_LABELS[value] }),
);
export const APPLY_OUT_STOCK_PROCESSES = '2,4,5';
/** dot-1672: ddl applyType ApplyOutStock gốc = EnumApplyType + Tất cả. */
export const APPLY_TYPE_OPTIONS = Object.entries(APPLY_TYPE_LABELS).map(
  ([value, label]) => ({ value, label }),
);
/**
 * dot-1686: selector Khoa lĩnh slbm ApplyOutStock gốc đổi nguồn
 * theo applyType — '1' Khoa phòng lĩnh nạp
 * GetDeptmentSelecotrTree (khoa zt Enable, id/text), '2' Kho lĩnh
 * nạp Warehouse/GetPatientTreeSelectJson (kho zt Enable, id/text),
 * '' Tất cả chỉ còn option Tất cả (trigger change gốc không nạp).
 * BFF đã có đúng hai action tương ứng: WarehouseDeptTree (cùng
 * GetList khoa Enable + TreeViewModel id/text) và
 * WarehouseTypeTree (cùng IQueryable kho Enable + TreeSelectModel
 * id/text, tên action lệch nhưng contract khớp gốc). Backend
 * ApplyBillQueryV2 đã lọc rkbmId == slbm khi slbm khác rỗng.
 */
export const APPLY_SLBM_OPTIONS_ACTION_BY_TYPE: Record<string, string> = {
  '1': 'WarehouseDeptTree',
  '2': 'WarehouseTypeTree',
};
/**
 * dot-1679: WarehouseStorageQuery.cshtml gốc đọc querystring ygq —
 * chỉ đúng 'true' mới tick Đã hết hạn (link dashboard gốc HomeApp
 * '/WarehouseStorageQuery?ygq=true' Vật tư quá hạn); giá trị
 * khác/mảng/undefined bỏ qua, giữ chưa tick (fail-closed, backend
 * cũng chỉ lọc khi ygq='true').
 */
export function herpWarehouseYgqFromQuery(
  raw: string | string[] | undefined,
): boolean {
  return raw === 'true';
}

/**
 * dot-1708: widget Vật tư quá hạn dashboard gốc HomeApp
 * AssembleNeedDealHtml chọn ĐÚNG MỘT đích theo cấp kho hiện tại —
 * EnumWarehouseLevel.OneLevel (1, tổng kho) ->
 * ExpiredStorageQuery; mọi cấp còn lại (default, kho khoa phòng)
 * -> WarehouseStorageQuery?ygq=true. Trước Next hiện cả hai entry
 * het-han + ton-kho?ygq vô điều kiện nên kho cấp 1 thấy thêm link
 * tồn-kho-quá-hạn không có ở gốc và ngược lại. Kho hiện tại =
 * phần tử đầu CurrentUserKfList (LoginController.OprBeforeSave
 * currentKfLevel = kflist[0].kfLeve; Herp.API CurrentUserKfList
 * trả Constants.CurrentKf.kfList {kfId,kfName,kfLeve}); rỗng/lỗi/
 * kfLeve lạ rơi về default gốc như switch default.
 */
export interface HerpDashboardModule {
  href: string; name: string; desc: string; status: string;
}
export function herpDashboardExpiredModule(
  kfRows: readonly Record<string, unknown>[] | null | undefined,
): HerpDashboardModule {
  // dot-2093: kfLeve int (LoginUserCurrentKfModel) — Number() trần
  // nhận true/[1]/"0x1"/"1e0"/"1.0" thành kho cấp 1 giả, hiện sai
  // đích quá hạn; chỉ số 1/chuỗi nguyên thập phân =1 ("01" như cũ).
  const rawLevel = kfRows?.[0]?.kfLeve;
  const level =
    rawLevel === 1 ||
    (typeof rawLevel === 'string' && /^0*1$/.test(rawLevel.trim()))
      ? 1
      : 0;
  return level === 1
    ? { href: '/kho/het-han', name: 'Vật tư hết hạn', desc: 'Vật tư sắp/đã hết hạn theo lô — cảnh báo cố định.', status: 'Dữ liệu thật qua API gốc' }
    : { href: '/kho/ton-kho?ygq=true', name: 'Vật tư quá hạn', desc: 'Tồn kho đã quá hạn theo lô — mở sẵn lọc Đã hết hạn như trang tổng quan gốc.', status: 'Dữ liệu thật qua API gốc' };
}

/** dot-1672: startTime gốc AddMonths(-1) 00:00, endTime hôm nay
 * +1 giờ (ô date + BFF cuối ngày); kẹp cuối tháng như AddMonths. */
export function herpApplyOutStockSearchDates(now = new Date()): {
  oneMonthAgo: string; today: string;
} {
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
  // dot-1693: y/m/d giờ Việt Nam (m 0-based cho phép tính cũ).
  const vn = herpVietnamParts(now);
  const y = vn.year; const m = vn.month - 1; const d = vn.day;
  const py = m === 0 ? y - 1 : y; const pm = m === 0 ? 11 : m - 1;
  const lastDay = new Date(Date.UTC(py, pm + 1, 0)).getUTCDate();
  return { oneMonthAgo: fmt(py, pm, Math.min(d, lastDay)), today: fmt(y, m, d) };
}

/** cap-phat chính; CreatorCode/ckbmId/rkbmId trong row nhưng không hiện. */
export const APPLY_BILL_COLUMNS: ChungTuColumn[] = [
  { key: 'applyProcess', label: 'Trạng thái xử lý', format: APPLY_PROCESS_LABELS },
  { key: 'applyType', label: 'Loại phiếu', format: APPLY_TYPE_LABELS },
  { key: 'sldh', label: 'Số phiếu' },
  { key: 'ckbmmc', label: 'Kho xuất' },
  { key: 'rkbmmc', label: 'Kho nhập' },
  { key: 'rkksmc', label: 'Khoa nhập' },
  { key: 'CreateTime', label: 'Thời gian tạo' },
  { key: 'CreatorName', label: 'Người tạo' },
];

/** cap-phat chi tiết (lưới 2 ApplyBill/Query); productId gốc không hiện. */
export const APPLY_BILL_DETAIL_COLUMNS: ChungTuColumn[] = [
  { key: 'lbmc', label: 'Loại' },
  { key: 'wzmc', label: 'Tên' },
  { key: 'slStr', label: 'Số lượng lĩnh' },
  { key: 'yfslStr', label: 'Số lượng đã phát' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'brand', label: 'Nhãn hiệu' },
  { key: 'sccj', label: 'Nhà sản xuất' },
];

/** het-han; productId gốc hidden, zt trong row nhưng không hiện. */
export const EXPIRED_STORAGE_COLUMNS: ChungTuColumn[] = [
  { key: 'wzmc', label: 'Tên' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'yxq', label: 'Hạn sử dụng' },
  { key: 'ph', label: 'Số lô' },
  { key: 'pc', label: 'Lô' },
  { key: 'bmkcslStr', label: 'Số lượng' },
  { key: 'bmjjdjdw', label: 'Đơn vị đơn giá' },
  { key: 'jjze', label: 'Tổng giá nhập' },
  { key: 'lb', label: 'Loại' },
  { key: 'brand', label: 'Thương hiệu' },
  { key: 'sccj', label: 'Nhà sản xuất' },
];

/** ket-chuyen; kcsl/productId gốc hidden. */
export const CARRY_OVER_COLUMNS: ChungTuColumn[] = [
  { key: 'wzmc', label: 'Tên vật tư' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'jzsl', label: 'Kết chuyển số lượng' },
  { key: 'pc', label: 'Lô' },
  { key: 'ph', label: 'Số lô' },
  { key: 'lsj', label: 'Đơn giá bán lẻ' },
  { key: 'bmdwmc', label: 'Đơn vị' },
  { key: 'lsze', label: 'Tổng bán lẻ' },
  { key: 'supplierName', label: 'Nhà sản xuất' },
  { key: 'CreateTime', label: 'Thời gian tạo' },
];

/** kiem-ke (gridKCInfo có lô); pdmxId/productId gốc hidden. */
export const INVENTORY_COLUMNS: ChungTuColumn[] = [
  { key: 'wzmc', label: 'Tên vật tư' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'llsl', label: 'Số lượng lý thuyết' },
  { key: 'deptSjsl', label: '(Thực tế) Số khoa phòng' },
  { key: 'deptdw', label: 'Đơn vị' },
  { key: 'minSjsl', label: '(Thực tế) Số nhỏ nhất' },
  { key: 'zxdw', label: 'Đơn vị' },
  { key: 'zhyz', label: 'Hệ số' },
  { key: 'ph', label: 'Số lô' },
  { key: 'pc', label: 'Lô' },
  { key: 'yxq', label: 'Hạn sử dụng' },
  { key: 'lsj', label: 'Giá bán lẻ' },
  { key: 'lllsje', label: 'Thành tiền bán lẻ(Lý)' },
  { key: 'sjlsje', label: 'Thành tiền bán lẻ(Thực)' },
  { key: 'py', label: 'Phiên âm' },
];

/** thong-ke; qclsze/qmlsze/productId gốc hidden. */
export const PSI_STATISTICS_COLUMNS: ChungTuColumn[] = [
  { key: 'lbmc', label: 'Loại' },
  { key: 'wzmc', label: 'Tên vật tư' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'bmdwmc', label: 'Đơn vị định giá' },
  { key: 'qcsl', label: 'Đầu kỳ số lượng' },
  { key: 'rksl', label: 'Số lượng nhập kho' },
  { key: 'rklsze', label: 'Tổng bán lẻ nhập kho' },
  { key: 'cksl', label: 'Số lượng xuất kho' },
  { key: 'cklsze', label: 'Tổng bán lẻ xuất kho' },
  { key: 'sysl', label: 'Số lượng lãi lỗ' },
  { key: 'sylsze', label: 'Tổng bán lẻ lãi lỗ' },
  { key: 'qmsl', label: 'Cuối kỳ số lượng' },
  { key: 'tjsyze', label: 'Điều chỉnh giá tổng lãi lỗ' },
];

/** ton-kho chính; lsj/bmdwmc/lsze/yxqStr/productId gốc hidden/không chọn. */
export const WAREHOUSE_STORAGE_COLUMNS: ChungTuColumn[] = [
  { key: 'wzmc', label: 'Tên' },
  { key: 'py', label: 'Phiên âm' },
  { key: 'lb', label: 'Loại' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'slStr', label: 'Số lượng' },
  { key: 'jjze', label: 'Tổng giá nhập' },
  { key: 'brand', label: 'Thương hiệu' },
  { key: 'sccj', label: 'Nhà sản xuất' },
];

/** ton-kho chi tiết theo lô; productId gốc hidden, zt icon gốc không hiện. */
export const WAREHOUSE_STORAGE_DETAIL_COLUMNS: ChungTuColumn[] = [
  { key: 'wzmc', label: 'Tên' },
  { key: 'ph', label: 'Số lô' },
  { key: 'pc', label: 'Lô' },
  { key: 'bmkcslStr', label: 'Số lượng tồn kho' },
  { key: 'bmdjslStr', label: 'Số lượng đóng băng' },
  { key: 'jj', label: 'Đơn giá nhập' },
  { key: 'bmdwmc', label: 'Đơn vị định giá' },
  { key: 'jjze', label: 'Tổng giá nhập' },
  { key: 'yxq', label: 'Hạn sử dụng' },
];

/**
 * dot-1540 lai-lo: colModel gốc QueryProfitAndLoss (VLossAndProditEntity
 * qua SelectLossAndProditInfoList), thay cột tự suy slice-8 (lộ
 * productId GUID hidden gốc, sybz enum thô, cắt cột sau). sybz
 * formatter gốc: '1' Báo thừa, còn lại Báo hỏng (giá trị thật chỉ
 * 0/1 từ kc_syyy.sybz); productId gốc hidden không hiện.
 */
export const LOSS_SYBZ_LABELS: Record<string, string> = {
  '1': 'Báo thừa',
  '0': 'Báo hỏng',
};

export const LOSS_PROFIT_COLUMNS: ChungTuColumn[] = [
  { key: 'sybz', label: 'Dấu hiệu lãi lỗ', format: LOSS_SYBZ_LABELS },
  { key: 'syyy', label: 'Nguyên nhân lãi lỗ' },
  { key: 'djh', label: 'Số phiếu' },
  { key: 'wzmc', label: 'Tên vật tư' },
  { key: 'syslStr', label: 'Số lượng lãi lỗ' },
  { key: 'jj', label: 'Giá nhập' },
  { key: 'lsj', label: 'Giá bán lẻ' },
  { key: 'ljze', label: 'Tổng bán lẻ' },
  { key: 'Bgsj', label: 'Thời gian báo cáo' },
  { key: 'lb', label: 'Loại vật tư' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'cd', label: 'Xuất xứ' },
  { key: 'Ph', label: 'Số lô' },
  { key: 'Yxq', label: 'Hạn sử dụng' },
  { key: 'Zrr', label: 'Người chịu trách nhiệm' },
];

/**
 * dot-1570: filter tồn-kho/hết-hạn còn thiếu so form gốc
 * WarehouseStorageQuery/ExpiredStorageQuery (lb/kzbz/wzzt/xslkc
 * đều vào formSerialize; API WarehouseStorage/ExpiredStorage đã
 * nhận đủ, SQL lọc wz.typeId/rpw.zt/wz.zt và xslkc='0' bỏ tồn 0).
 * lb nạp TypeTree (API bọc GetPatientTreeSelectJson gốc:
 * zt='1', id=Id/text=name) như bindSelect gốc. Mặc định khác
 * nhau theo view: tồn-kho kzbz/wzzt='' (Tất cả, không gửi =
 * backend '') + xslkc='1'; hết-hạn kzbz='1'/wzzt='1' (selected
 * gốc) + xslkc='0' — trước đây Next không gửi nên hết-hạn lẫn
 * vật tư kiểm soát/không hiệu lực/tồn 0 khác gốc.
 */
export const STORAGE_KZBZ_OPTIONS = [
  { value: '1', label: 'Bình thường' },
  { value: '0', label: 'Kiểm soát' },
];
export const STORAGE_WZZT_OPTIONS = [
  { value: '1', label: 'Hiệu lực' },
  { value: '0', label: 'Không hiệu lực' },
];
export const STORAGE_XSLKC_OPTIONS = [
  { value: '1', label: 'Có' },
  { value: '0', label: 'Không' },
];
