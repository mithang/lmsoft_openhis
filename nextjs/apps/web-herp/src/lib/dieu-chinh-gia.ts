import type { ChungTuColumn } from '@/lib/chung-tu';

/**
 * Cột tường minh điều chỉnh giá (dot-1381) — thay cột tự suy
 * Object.keys tối đa 8 (shzt hiện mã số thô) bằng colModel gốc
 * PriceAdjustment/PriceAdjustmentApproval.cshtml.
 * Nguồn key thật: PriceApprovalList -> WzPriceAdjustmentDmnService.
 * GetPriceAdjustmentList (SQL chọn wztjId, shzt, zxbz, lbmc, wzmc, gg,
 * lsj, ylsj, zhyz, dwmc, supplierName, zt, tzwj, tzsj, zxsj, Isgq)
 * -> VPriceAdjustmentInfoEntity. Cột gốc hidden (zxbz, Isgq, wztjId;
 * productId gốc khai hidden nhưng SQL không chọn) không hiển thị —
 * wztjId vẫn nằm trong row cho rowActions.
 * Chỉ hiển thị: row gốc không đổi nên filter shzt/inputCode và payload
 * duyệt/thực thi giữ mã số nguyên vẹn.
 */

/**
 * Formatter shzt gốc PriceAdjustmentApproval.cshtml: switch theo
 * EnumTjShzt rồi trả GetDescription() — nhãn = [Description] trong
 * Herp EnumDB.cs. KHÁC EnumAuditState của chứng từ kho
 * (RECEIPT_SHZT_LABELS dot-1367: 0 Chờ xử lý / 2 Không duyệt /
 * 3 Đã hủy / 4 Lưu tạm) nên map riêng opt-in theo cột này, không map
 * toàn cục theo key 'shzt'. Mã lạ (vd 4) giữ nguyên mã như cơ chế
 * dot-1367 (gốc hiện trống — không giấu dữ liệu lạ).
 */
export const PRICE_ADJUSTMENT_SHZT_LABELS: Record<string, string> = {
  '0': 'Chưa duyệt',
  '1': 'Đã duyệt',
  '2': 'Đã từ chối',
  '3': 'Đã thu hồi',
};

/** Cột zt gốc formatter icon toggle 1/0; nhãn theo Enumzt [Description]. */
export const PRICE_ADJUSTMENT_ZT_LABELS: Record<string, string> = {
  '0': 'Không hiệu lực',
  '1': 'Hiệu lực',
};

/** Thứ tự/nhãn đúng colModel gốc (supplierName gốc nhãn 'Nhà sản xuất'). */
export const PRICE_ADJUSTMENT_COLUMNS: ChungTuColumn[] = [
  { key: 'shzt', label: 'Trạng thái duyệt', format: PRICE_ADJUSTMENT_SHZT_LABELS },
  { key: 'lbmc', label: 'Loại' },
  { key: 'wzmc', label: 'Tên vật tư' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'ylsj', label: 'Giá bán lẻ cũ' },
  { key: 'lsj', label: 'Giá bán lẻ mới' },
  { key: 'dwmc', label: 'Đơn vị định giá' },
  { key: 'zhyz', label: 'Hệ số chuyển đổi' },
  { key: 'tzwj', label: 'Văn bản điều chỉnh' },
  { key: 'zxsj', label: 'Thời gian thực hiện dự kiến' },
  { key: 'supplierName', label: 'Nhà sản xuất' },
  { key: 'tzsj', label: 'Thời gian gửi' },
  { key: 'zt', label: 'Hiệu lực', format: PRICE_ADJUSTMENT_ZT_LABELS },
];
