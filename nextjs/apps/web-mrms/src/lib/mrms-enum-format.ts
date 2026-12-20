/**
 * dot-1532: enum MRMS hiển thị nhãn thay mã thô trên lưới/panel chi tiết.
 * Trước đây ParityGrid cell() chỉ qua formatCellValue (@his-next/i18n,
 * chỉ biết zt/ghzt) nên cột tường minh XB/bazt/RecordStu hiện "1"/"2"/"3"
 * trần, trong khi view gốc đều có formatter:
 * - XB/sex (EnumSex, EnumDB.cs:49-61): 1 Nam, 2 Nữ, 0/9 Giới tính chưa
 *   rõ; formatter MainRecord/Index.cshtml + OutHosPatQuery.cshtml else
 *   "Chưa rõ" — mã số lạ cũng "Chưa rõ", text đã là nhãn thì giữ nguyên.
 * - bazt (Enumbazt 1/2/3): formatter lưới MainRecord/Index.cshtml
 *   :198-210 — 1 Chờ nhập, 2 Chờ lưu trữ, 3 Đã lưu trữ (khác mô tả
 *   enum "Đã nhập" của lrz=2 mà filter đang dùng; ô lưới theo formatter
 *   lưới gốc, filter giữ nguyên).
 * - RecordStu (EnumRecordStu 1-4): formatter RecordStuMS
 *   OutHosPatQuery.cshtml:102-118 — 1 Đã gửi, 2 Đã trả lại,
 *   3 Đã ký nhận, 4 Chưa gửi.
 * - zybz (EnumZYBZ, dot-1554): formatter cột "Trạng thái" lưới ký
 *   nhận Receive.cshtml:410-424 — 2/3 Xuất viện, 1 Đang nội trú,
 *   7 Chuyển khu, 9 Hủy nhập viện, còn lại (kể cả 0) "Khác";
 *   text sẵn giữ nguyên như XB.
 * Mã lạ của bazt/RecordStu giữ nguyên mã (gốc formatter trả "" nhưng
 * giấu dữ liệu thì mất tín hiệu; không đoán nhãn). Chỉ hiển thị:
 * key/payload/filter không đổi. Rỗng/null trả null để caller hiện "—"
 * thống nhất với formatCellValue (trước đây null hiện trống trơn còn
 * chuỗi rỗng hiện "—").
 */
const SEX_LABELS: Record<string, string> = {
  '0': 'Giới tính chưa rõ',
  '1': 'Nam',
  '2': 'Nữ',
  '9': 'Giới tính chưa rõ',
};

const BAZT_LABELS: Record<string, string> = {
  '1': 'Chờ nhập',
  '2': 'Chờ lưu trữ',
  '3': 'Đã lưu trữ',
};

const RECORD_STU_LABELS: Record<string, string> = {
  '1': 'Đã gửi',
  '2': 'Đã trả lại',
  '3': 'Đã ký nhận',
  '4': 'Chưa gửi',
};

const ZYBZ_LABELS: Record<string, string> = {
  '1': 'Đang nội trú',
  '2': 'Xuất viện',
  '3': 'Xuất viện',
  '7': 'Chuyển khu',
  '9': 'Hủy nhập viện',
};

/**
 * Nhãn enum MRMS cho một ô theo key cột; null = không phải enum MRMS
 * (caller format như cũ), '' = rỗng (caller hiện "—").
 */
export function mrmsEnumLabel(value: unknown, key?: string): string | null {
  if (value === null || value === undefined || value === '') return '';
  const k = (key ?? '').toLowerCase();
  if (!['xb', 'sex', 'bazt', 'recordstu', 'zybz'].includes(k)) return null;
  // dot-2056: cột enum chỉ nhận mã scalar — mảng ['1'] trước đây khớp
  // nhãn giả, object/bool/Infinity/trắng thành mã lạ; nay '' -> '—'.
  const s =
    typeof value === 'string'
      ? value.trim()
      : typeof value === 'number' && Number.isFinite(value)
        ? String(value)
        : '';
  if (s === '') return '';
  if (k === 'xb' || k === 'sex') {
    if (SEX_LABELS[s]) return SEX_LABELS[s];
    // Mã số lạ: formatter gốc else "Chưa rõ"; text sẵn (Nam/Nữ) giữ.
    return /^-?\d+$/.test(s) ? 'Chưa rõ' : null;
  }
  if (k === 'bazt') return BAZT_LABELS[s] ?? null;
  if (k === 'recordstu') return RECORD_STU_LABELS[s] ?? null;
  if (k === 'zybz') {
    if (ZYBZ_LABELS[s]) return ZYBZ_LABELS[s];
    // Formatter gốc else "Khác" (kể cả 0); text sẵn giữ nguyên.
    return /^-?\d+$/.test(s) ? 'Khác' : null;
  }
  return null;
}
