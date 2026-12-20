/**
 * Phí bệnh nhân / phí BHYT (dot-160) — nhãn khoản mục đúng
 * MainFeeInfo.cshtml gốc (attr-desc) và cột quyết toán Sett zy_js
 * (nhãn như web-sett quyết toán). Hàm thuần cho view + unit test.
 * Chỉ hiển thị số backend trả; null/thiếu hiện '—', không bịa 0.
 */

import { identityText } from './identity-text';

/** dot-2065: khóa dòng quyết toán từ jsnm qua identityText + index —
 * jsnm mảng ['123']/object/bool/Infinity/chuỗi 'Infinity' thành
 * 'row-<index>' thay khóa giả '[object Object]'/'123' trùng nhau;
 * jsnm thật (chuỗi trim/số hữu hạn) giữ, trùng jsnm vẫn tách index. */
export function settlementRowKey(
  row: Record<string, unknown> | null | undefined,
  index: number,
): string {
  const id = identityText(row?.jsnm);
  return id === '' ? `row-${index}` : `${id}-${index}`;
}

export const FEE_ITEMS: { key: string; label: string }[] = [
  { key: 'ZFY', label: 'Tổng chi phí nội trú' },
  { key: 'ZFJE', label: 'Số tiền tự trả' },
  { key: 'QTFY', label: 'Thanh toán khác' },
  { key: 'YLFUF', label: 'Phí dịch vụ y tế chung' },
  { key: 'ZLCZF', label: 'Phí thao tác điều trị chung' },
  { key: 'HLF', label: 'Phí điều dưỡng' },
  { key: 'BLZDF', label: 'Phí chẩn đoán bệnh lý' },
  { key: 'SYSZDF', label: 'Phí chẩn đoán xét nghiệm' },
  { key: 'YXXZDF', label: 'Phí chẩn đoán hình ảnh' },
  { key: 'LCZDXMF', label: 'Phí hạng mục chẩn đoán lâm sàng' },
  { key: 'FSSZLXMF', label: 'Phí hạng mục điều trị không phẫu thuật' },
  { key: 'WLZLF', label: 'Phí vật lý trị liệu lâm sàng' },
  { key: 'SSZLF', label: 'Phí điều trị phẫu thuật' },
  { key: 'MAF', label: 'Phí gây mê' },
  { key: 'SSF', label: 'Phí phẫu thuật' },
  { key: 'KFF', label: 'Phí phục hồi chức năng' },
  { key: 'ZYZLF', label: 'Chi phí điều trị đông y' },
  { key: 'XYF', label: 'Chi phí thuốc tây' },
  { key: 'KJYWF', label: 'Chi phí kháng sinh' },
  { key: 'ZCYF', label: 'Chi phí thuốc thành phẩm đông y' },
  { key: 'ZCYF1', label: 'Chi phí thuốc đông y' },
  { key: 'XF', label: 'Chi phí máu' },
  { key: 'BDBLZPF', label: 'Chi phí chế phẩm albumin' },
  { key: 'QDBLZPF', label: 'Chi phí chế phẩm globulin' },
  { key: 'NXYZLZPF', label: 'Chi phí chế phẩm yếu tố đông máu' },
  { key: 'XBYZLZPF', label: 'Chi phí chế phẩm cytokine' },
  { key: 'HCYYCLF', label: 'Chi phí vật tư y tế dùng một lần cho kiểm tra' },
  { key: 'YYCLF', label: 'Chi phí vật tư y tế dùng một lần cho điều trị' },
  { key: 'YCXYYCLF', label: 'Chi phí vật tư y tế dùng một lần cho phẫu thuật' },
  { key: 'QTF', label: 'Phí khác' },
];

export const SETTLEMENT_COLUMNS: { key: string; label: string }[] = [
  { key: 'jsnm', label: 'Số quyết toán' },
  { key: 'zyts', label: 'Ngày nằm viện' },
  { key: 'zje', label: 'Tổng tiền' },
  { key: 'zlfy', label: 'Phí điều trị' },
  { key: 'zffy', label: 'Tự trả' },
  { key: 'flzffy', label: 'Phân loại tự trả' },
  { key: 'jzfy', label: 'BHYT trả' },
  { key: 'xjzf', label: 'Tiền mặt tự trả' },
  { key: 'fph', label: 'Số hóa đơn' },
  { key: 'jszt', label: 'Trạng thái' },
  { key: 'jsksrq', label: 'Từ ngày' },
  { key: 'jsjsrq', label: 'Đến ngày' },
];

/**
 * dot-2066: số tiền thật — chỉ số hữu hạn hoặc chuỗi số (trim);
 * object/mảng (Number(['5']) === 5 tiền giả)/bool (Number(true)
 * === 1)/Infinity/NaN/chuỗi 'Infinity'/'NaN'/chuỗi trắng (Number
 * === 0)/chuỗi không phải số -> null như thiếu dữ liệu.
 */
function feeNumber(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const s = v.trim();
    // Chỉ dạng thập phân (chặn 'Infinity'/'NaN'/hex '0x10' Number() nhận).
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Định dạng tiền vi-VN; null/rỗng/rác/không phải số → '—' (không bịa 0,
 * không hiện '[object Object]'/'true'/'Infinity'). */
export function formatFee(v: unknown): string {
  const n = feeNumber(v);
  if (n === null) return '—';
  return n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
}

/** Có khoản mục nào có số thật không (phân biệt trống thật với có dữ liệu;
 * object/bool/mảng/Infinity không tính là có dữ liệu phí). */
export function hasFeeData(fee: Record<string, unknown> | null | undefined): boolean {
  if (!fee || typeof fee !== 'object' || Array.isArray(fee)) return false;
  return FEE_ITEMS.some(({ key }) => feeNumber(fee[key]) !== null);
}
