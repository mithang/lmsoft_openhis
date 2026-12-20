import { RECEIPT_SHZT_LABELS, type ChungTuColumn } from '@/lib/chung-tu';
import { herpVietnamParts } from '@/lib/herp-date';

/**
 * Cột tường minh nhóm mua-hang (dot-1370) — thay cột tự suy Object.keys
 * tối đa 8 qua LABELS/fieldLabel (fallback 'Trường dữ liệu', có thể lộ
 * OrganizeId/CreatorCode/zt vì PurchaseGrid/ReturnedGrid là `select *`
 * trên PurchaseEntity/ReturnedEntity, chi tiết `cgmx.*`/`thmx.*`).
 * Key thật theo action Herp.API -> service/SQL -> VO/entity; thứ tự,
 * nhãn, cột hidden và formatter theo colModel gốc .NET:
 * PurchasingPlanQuery, PurchaseOrderQuery, Purchase/Index, Purchase/
 * ReIndex, Purchase/Bill (YY156), Purchase/Delivery (YY153),
 * Purchase/BillPay (YY157VO). Newtonsoft không contract resolver nên
 * giữ nguyên tên property (kể cả hoa: SJTHRQ, FPBH...).
 * Chỉ hiển thị: row gốc không đổi nên detailParam/idField/rowActions
 * (cgdh/orderNo/cgId/thId) và payload xóa giữ nguyên.
 * Trang mua-hang/tra-cuu (YyQuery) khai riêng ở lib/mua-hang-yy.ts
 * (dot-1467): 11 mã YY trả 11 struct khác nhau nên cột/ô tìm động
 * theo mã, không dùng một bộ cột tĩnh ở đây.
 */

/** EnumOrderTypeHrp [Description] (EnumDB.cs), formatter PurchaseOrderQuery. */
export const ORDER_TYPE_LABELS: Record<string, string> = {
  '0': 'Phiếu lưu tạm',
  '1': 'Phiếu chính thức',
  '2': 'Phiếu hủy',
};

/**
 * dot-1663: option lọc đúng gốc PurchasingPlanQuery/
 * PurchaseOrderQuery — DropDownList "Tất cả" + enum, assembleParam
 * đổi '' thành sentinel (-1 auditState/orderType, -2 orderProcess
 * ẩn display:none) để SQL không lọc. Next trước đây don-hang
 * thiếu hẳn orderType/orderProcess nên backend OrderInfo mặc
 * định ?? 0/0 = chỉ Phiếu lưu tạm + Chờ xử lý, đơn chính thức/
 * đã xử lý không bao giờ hiện; ke-hoach auditState trống bị
 * HerpViews bỏ khỏi query (backend ?? -1 nên đúng Tất cả nhưng
 * không tường minh). Nay gửi sentinel tường minh như gốc.
 */
export const PLAN_AUDIT_STATE_OPTIONS = [
  { value: '-1', label: 'Tất cả' },
  { value: '0', label: 'Chờ xử lý' },
  { value: '1', label: 'Đã duyệt' },
  { value: '2', label: 'Không duyệt' },
  { value: '3', label: 'Đã hủy' },
  { value: '4', label: 'Lưu tạm' },
];
export const ORDER_TYPE_OPTIONS = [
  { value: '-1', label: 'Tất cả' },
  { value: '0', label: 'Phiếu lưu tạm' },
  { value: '1', label: 'Phiếu chính thức' },
  { value: '2', label: 'Phiếu hủy' },
];

/**
 * dot-1663: ngày mặc định ô tìm đúng gốc — PurchasingPlanQuery/
 * PurchaseOrderQuery kssj đầu tháng 00:00, jssj hôm nay+2 giờ
 * (ô date hôm nay + BFF jssj cuối ngày cho PlanInfo/OrderInfo);
 * Purchase/Index + Purchase/ReIndex kssj hôm nay-6 tháng
 * (AddMonths(-6) kẹp cuối tháng), jssj hôm nay (SQL tự
 * +' 23:59:59'). Trước đây 4 trang ngày trống nên backend
 * StartDate/EndDate 1900..2999 hiện mọi thời gian.
 */
export function herpPurchaseSearchDates(now: Date = new Date()): {
  firstOfMonth: string;
  today: string;
  sixMonthsAgo: string;
} {
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (y: number, m: number, d: number) =>
    `${y}-${pad(m + 1)}-${pad(d)}`;
  // dot-1693: y/m/d giờ Việt Nam (m 0-based cho phép tính cũ).
  const vn = herpVietnamParts(now);
  const y = vn.year;
  const m = vn.month - 1;
  const targetMonth = m - 6;
  const ty = y + Math.floor(targetMonth / 12);
  const tm = ((targetMonth % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return {
    firstOfMonth: fmt(y, m, 1),
    today: fmt(y, m, vn.day),
    sixMonthsAgo: fmt(ty, tm, Math.min(vn.day, lastDay)),
  };
}

/** Formatter Purchase/Index.cshtml: ddlx/ddzt/cgfs/sfhbsfw. */
export const PURCHASE_DDLX_LABELS: Record<string, string> = {
  '1': 'Đơn mua sắm tự thực hiện của bệnh viện',
  '2': 'Đơn mua sắm kho thuốc ủy thác',
};
export const PURCHASE_DDZT_LABELS: Record<string, string> = {
  '1': 'Đã lưu',
  '2': 'Đã truyền báo',
  '3': 'Đã nghiệm thu',
};
/** cgfs dùng chung Purchase/Index + ReIndex (CGFS). */
export const PURCHASE_CGFS_LABELS: Record<string, string> = {
  '1': 'Mua sắm ngoài hệ thống',
  '2': 'Mua sắm theo hệ thống',
};
/** sfhbsfw/SFHBSFW dùng chung Purchase/Index + ReIndex. */
export const PURCHASE_SFHBSFW_LABELS: Record<string, string> = {
  '0': 'Không',
  '1': 'Có',
};
/**
 * Formatter ReIndex thdzt: `== 00/01/02` (so lỏng JS) -> 0 Đã lưu,
 * 1 Đã truyền báo, 2 Đã trả hàng; gốc còn lại cũng 'Đã lưu', ở đây mã
 * lạ giữ nguyên mã để không giấu dữ liệu lạ (như dot-1367).
 */
export const RETURNED_THDZT_LABELS: Record<string, string> = {
  '0': 'Đã lưu',
  '1': 'Đã truyền báo',
  '2': 'Đã trả hàng',
};

/** PlanInfo -> SelectPurchaseOrder -> VCgPurchaseOrderEntity (SQL 8 cột); rkbmCode/CreatorCode gốc hidden/không hiện. auditState = EnumAuditState như shzt dot-1367. */
export const PLAN_COLUMNS: ChungTuColumn[] = [
  { key: 'auditState', label: 'Trạng thái duyệt', format: RECEIPT_SHZT_LABELS },
  { key: 'cgdh', label: 'Số kế hoạch mua sắm' },
  { key: 'rkbmmc', label: 'Bộ phận mua sắm' },
  { key: 'remark', label: 'Ghi chú' },
  { key: 'CreatorName', label: 'Người tạo' },
  { key: 'CreateTime', label: 'Thời gian tạo' },
];

/** PlanDetail -> SelectPurchaseOrderDetail -> VCgPurchaseOrderDetailEntity; productId gốc hidden, pdId/unitId/sl/sjsl/zhyz/zxqds/jj/lbmc không có trong colModel gốc. */
export const PLAN_DETAIL_COLUMNS: ChungTuColumn[] = [
  { key: 'wzmc', label: 'Vật tư' },
  { key: 'slStr', label: 'Số lượng kế hoạch' },
  { key: 'sjslStr', label: 'Số lượng thực tế' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'brand', label: 'Nhãn hiệu' },
  { key: 'sccj', label: 'Nhà sản xuất' },
];

/** OrderInfo -> SelectCgOrder -> VCgOrderEntity (SQL 8 cột); orderProcess gốc hidden nên không hiện. */
export const ORDER_COLUMNS: ChungTuColumn[] = [
  { key: 'orderType', label: 'Loại đơn hàng', format: ORDER_TYPE_LABELS },
  { key: 'orderNo', label: 'Số đơn mua sắm' },
  { key: 'remark', label: 'Ghi chú' },
  { key: 'CreatorName', label: 'Người tạo' },
  { key: 'CreateTime', label: 'Thời gian tạo' },
  { key: 'LastModifierName', label: 'Người sửa gần nhất' },
  { key: 'LastModifyTime', label: 'Thời gian sửa' },
];

/** OrderDetailGroup -> SelectCgOrderDetailGroupByCgdh -> VCgOrderDetailEntity; productId gốc hidden, fph không có trong colModel gốc. */
export const ORDER_DETAIL_COLUMNS: ChungTuColumn[] = [
  { key: 'subOrderNo', label: 'Số đơn hàng con' },
  { key: 'cgdh', label: 'Kế hoạch mua sắm' },
  { key: 'deptName', label: 'Bộ phận mua sắm' },
  { key: 'wzmc', label: 'Vật tư' },
  { key: 'slStr', label: 'Số lượng mua' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'brand', label: 'Nhãn hiệu' },
  { key: 'jjStr', label: 'Giá nhập' },
  { key: 'sccj', label: 'Nhà sản xuất' },
  { key: 'gysmc', label: 'Nhà cung cấp' },
  { key: 'remark', label: 'Ghi chú' },
];

/**
 * PurchaseGrid -> GetPurchaseGridJson `select * xt_wz_cg` ->
 * PurchaseEntity. cgId gốc hidden; OrganizeId/czlx/yybm/CreatorCode/
 * CreateTime/LastModifyTime/LastModifierCode/zt không hiện.
 * Hai sửa lệch gốc có căn cứ: (1) cột 'Có kèm dịch vụ đi kèm không'
 * gốc khai name 'cgfs' trùng cột phương thức (bug colModel) — field
 * thật là sfhbsfw (entity + ValidatePurchase); (2) formatter psdbm
 * gốc trả cứng tên bệnh viện cho mọi dòng — không port tên cứng, hiện
 * mã điểm giao hàng thật.
 */
export const PURCHASE_COLUMNS: ChungTuColumn[] = [
  { key: 'ddsj', label: 'Thời gian đơn hàng' },
  { key: 'psdbm', label: 'Điểm giao hàng' },
  { key: 'ddlx', label: 'Loại đơn hàng', format: PURCHASE_DDLX_LABELS },
  { key: 'ddbh', label: 'Số đơn hàng' },
  { key: 'yyjhdh', label: 'Số kế hoạch của bệnh viện' },
  { key: 'zwdhrq', label: 'Ngày giao hàng muộn nhất' },
  { key: 'ddzt', label: 'Trạng thái đơn hàng', format: PURCHASE_DDZT_LABELS },
  { key: 'cgfs', label: 'Phương thức mua sắm', format: PURCHASE_CGFS_LABELS },
  { key: 'xtbm', label: 'Mã hệ thống' },
  { key: 'sfhbsfw', label: 'Có kèm dịch vụ đi kèm không', format: PURCHASE_SFHBSFW_LABELS },
  { key: 'jls', label: 'Số dòng chi tiết' },
];

/** PurchaseDetailById -> QueryPurchaseDetailbyId `cgmx.*` + productmc/qymc/*mc -> PurchaseDetailVO; cgmxId/cgId/OrganizeId/productCode/mã gốc cglx/sfjj/psyq/dcpsbs/CreatorCode/zt không hiện (đã có bản *mc). */
export const PURCHASE_DETAIL_COLUMNS: ChungTuColumn[] = [
  { key: 'sxh', label: 'Số thứ tự' },
  { key: 'productmc', label: 'Tên vật tư' },
  { key: 'cglxmc', label: 'Loại mua sắm' },
  { key: 'hctbdm', label: 'Mã thống nhất vật tư tiêu hao' },
  { key: 'hcxfdm', label: 'Mã phân loại vật tư tiêu hao' },
  { key: 'yybddm', label: 'Mã nội bộ bệnh viện' },
  { key: 'cgggxh', label: 'Quy cách mẫu mã mua sắm' },
  { key: 'pssm', label: 'Giải thích giao hàng' },
  { key: 'cgsl', label: 'Số lượng mua sắm' },
  { key: 'cgdj', label: 'Đơn giá mua sắm' },
  { key: 'qybm', label: 'Mã doanh nghiệp' },
  { key: 'sfjjmc', label: 'Có gấp không' },
  { key: 'psyqmc', label: 'Yêu cầu giao hàng' },
  { key: 'dcpsbsmc', label: 'Dấu hiệu giao hàng nhiều lần' },
  { key: 'cwxx', label: 'Thông tin vị trí kho' },
  { key: 'bzsm', label: 'Giải thích ghi chú' },
];

/** ReturnedGrid -> GetReturnedGridJson `select * xt_wz_th` -> ReturnedEntity. thId/CZLX/YYBM/PSDBM gốc hidden; OrganizeId/CreatorCode/zt không hiện. */
export const RETURNED_COLUMNS: ChungTuColumn[] = [
  { key: 'SJTHRQ', label: 'Ngày trả hàng thực tế' },
  { key: 'THDBH', label: 'Số phiếu trả hàng' },
  { key: 'CGFS', label: 'Phương thức mua sắm', format: PURCHASE_CGFS_LABELS },
  { key: 'XTBM', label: 'Mã hệ thống' },
  { key: 'SFHBSFW', label: 'Có kèm dịch vụ đi kèm không', format: PURCHASE_SFHBSFW_LABELS },
  { key: 'DDBH', label: 'Số đơn mua sắm' },
  { key: 'thdzt', label: 'Trạng thái đơn hàng', format: RETURNED_THDZT_LABELS },
  { key: 'JLS', label: 'Số dòng chi tiết' },
];

/** ReturnedDetailById -> QueryPurchaseReturnDetailbyId `thmx.*` + productmc/qymc/*mc -> PurchaseReturnDetailVO; thmxId/thId/OrganizeId/mã gốc CGLX/THLX/PSMXTMLX/CreatorCode/zt không hiện. */
export const RETURNED_DETAIL_COLUMNS: ChungTuColumn[] = [
  { key: 'SXH', label: 'Số thứ tự' },
  { key: 'cglxmc', label: 'Loại mua sắm' },
  { key: 'thlxmc', label: 'Loại trả hàng' },
  { key: 'HCTBDM', label: 'Mã thống nhất vật tư tiêu hao' },
  { key: 'HCXFDM', label: 'Mã phân loại vật tư tiêu hao' },
  { key: 'YYBDDM', label: 'Mã nội bộ bệnh viện' },
  { key: 'CGGGXH', label: 'Quy cách mẫu mã mua sắm' },
  { key: 'SCPH', label: 'Số lô sản xuất' },
  { key: 'SCRQ', label: 'Ngày sản xuất' },
  { key: 'YXRQ', label: 'Ngày hiệu lực' },
  { key: 'psmxtmlxmc', label: 'Loại mã vạch chi tiết phiếu giao hàng' },
  { key: 'PSMXTM', label: 'Mã vạch chi tiết phiếu giao hàng' },
  { key: 'THSL', label: 'Số lượng trả hàng' },
  { key: 'THDJ', label: 'Đơn giá trả hàng' },
  { key: 'QYBM', label: 'Mã doanh nghiệp' },
  { key: 'THYY', label: 'Lý do trả hàng' },
];

/**
 * BillGrid -> Purchase_YY156 -> OutputStructYY156 (32 field), nhãn
 * Bill.cshtml. FPBH/FPH gốc cùng nhãn 'Số hóa đơn' — giữ đúng gốc,
 * không bịa phân biệt ngữ nghĩa. Id/py/name ở Bill.cshtml là lưới nhà
 * cung cấp riêng, không có trong action này nên không khai.
 */
export const BILL_COLUMNS: ChungTuColumn[] = [
  { key: 'FPBH', label: 'Số hóa đơn' },
  { key: 'FPMXBH', label: 'Số chi tiết hóa đơn' },
  { key: 'FPDM', label: 'Mã hóa đơn' },
  { key: 'FPH', label: 'Số hóa đơn' },
  { key: 'FPRQ', label: 'Ngày hóa đơn' },
  { key: 'FPHSZJE', label: 'Tổng số tiền hóa đơn đã gồm thuế' },
  { key: 'QYBM', label: 'Mã doanh nghiệp' },
  { key: 'YYBM', label: 'Mã bệnh viện' },
  { key: 'PSDBM', label: 'Mã điểm giao hàng' },
  { key: 'CGLX', label: 'Loại mua sắm' },
  { key: 'FPBZ', label: 'Ghi chú hóa đơn' },
  { key: 'SFWPSFP', label: 'Có hóa đơn không kèm giao hàng không' },
  { key: 'WPSFPSM', label: 'Giải thích hóa đơn không kèm giao hàng' },
  { key: 'SFCH', label: 'Có đảo đỏ không' },
  { key: 'HCTBDM', label: 'Mã thống nhất vật tư tiêu hao' },
  { key: 'HCXFDM', label: 'Mã phân loại vật tư tiêu hao' },
  { key: 'YYBDDM', label: 'Mã nội bộ bệnh viện' },
  { key: 'GGHXSM', label: 'Giải thích quy cách mẫu mã' },
  { key: 'GLMXBH', label: 'Số chi tiết liên quan' },
  { key: 'XSDDH', label: 'Số đơn bán hàng' },
  { key: 'SCPH', label: 'Số lô sản xuất' },
  { key: 'SCRQ', label: 'Ngày sản xuất' },
  { key: 'YXEQ', label: 'Ngày hiệu lực' },
  { key: 'SPSL', label: 'Số lượng hàng hóa' },
  { key: 'WSDJ', label: 'Đơn giá chưa gồm thuế' },
  { key: 'HSDJ', label: 'Đơn giá đã gồm thuế' },
  { key: 'SL', label: 'Thuế suất' },
  { key: 'SE', label: 'Số tiền thuế' },
  { key: 'HSJE', label: 'Số tiền đã gồm thuế' },
  { key: 'PFJ', label: 'Giá bán buôn' },
  { key: 'LSJ', label: 'Giá bán lẻ' },
  { key: 'ZCZH', label: 'Số giấy chứng nhận đăng ký' },
];

/**
 * DeliveryGrid -> Purchase_YY153 -> OutputStructYY153 (25 field),
 * nhãn Delivery.cshtml. PSYSLX (loại nghiệm thu, ô nhập gốc) không có
 * trong struct trả về nên không khai cột trống; Id/py/name là lưới
 * nhà cung cấp riêng. PSDBH/PSDH gốc cùng nhãn — giữ đúng gốc.
 */
export const DELIVERY_COLUMNS: ChungTuColumn[] = [
  { key: 'PSDBH', label: 'Số phiếu giao hàng' },
  { key: 'PSDBM', label: 'Mã điểm giao hàng' },
  { key: 'PSMXBH', label: 'Số chi tiết phiếu giao hàng' },
  { key: 'PSDH', label: 'Số phiếu giao hàng' },
  { key: 'QYBM', label: 'Mã doanh nghiệp' },
  { key: 'PSMXTMLX', label: 'Loại mã vạch chi tiết phiếu giao hàng' },
  { key: 'PSMXTM', label: 'Mã vạch chi tiết phiếu giao hàng' },
  { key: 'DDMXBH', label: 'Số chi tiết đơn mua sắm' },
  { key: 'YYJHDH', label: 'Số kế hoạch của bệnh viện' },
  { key: 'SXH', label: 'Số thứ tự' },
  { key: 'CWXX', label: 'Thông tin vị trí kho' },
  { key: 'XSDDH', label: 'Số đơn bán hàng' },
  { key: 'HCTBDM', label: 'Mã thống nhất vật tư tiêu hao' },
  { key: 'HCXFDM', label: 'Mã phân loại vật tư tiêu hao' },
  { key: 'YYBDDM', label: 'Mã nội bộ bệnh viện' },
  { key: 'PM', label: 'Tên mặt hàng' },
  { key: 'GG', label: 'Quy cách' },
  { key: 'XH', label: 'Mẫu mã' },
  { key: 'GGXHSM', label: 'Giải thích quy cách mẫu mã' },
  { key: 'DW', label: 'Đơn vị' },
  { key: 'SCQY', label: 'Tên doanh nghiệp sản xuất' },
  { key: 'SCPH', label: 'Số lô sản xuất' },
  { key: 'SCRQ', label: 'Ngày sản xuất' },
  { key: 'YXRQ', label: 'Ngày hiệu lực' },
  { key: 'PSL', label: 'Số lượng giao hàng' },
];

/**
 * BillPayGrid -> PurchaseYY157VO do API dựng (ZFBZ/QYMC/FPBH/FPDM/FPH/
 * FPRQ/FPHSZJE/QYBM/YYBM/PSDBM/FPZT), nhãn BillPay.cshtml; QYBM/FPZT
 * gốc hidden. CGLX/FPBZ/FPMXTS có trong VO nhưng API không gán và
 * không có trong colModel gốc nên không khai cột trống.
 */
export const BILL_PAY_COLUMNS: ChungTuColumn[] = [
  { key: 'FPBH', label: 'Số hóa đơn' },
  { key: 'FPDM', label: 'Mã hóa đơn' },
  { key: 'FPH', label: 'Số hóa đơn' },
  { key: 'FPRQ', label: 'Ngày hóa đơn' },
  { key: 'FPHSZJE', label: 'Tổng số tiền hóa đơn đã gồm thuế' },
  { key: 'QYMC', label: 'Tên doanh nghiệp' },
  { key: 'YYBM', label: 'Mã bệnh viện' },
  { key: 'PSDBM', label: 'Mã điểm giao hàng' },
  { key: 'ZFBZ', label: 'Dấu hiệu thanh toán' },
];
