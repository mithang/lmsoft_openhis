/**
 * Tóm tắt đợt nằm viện — chỉ hành chính + viện phí (tính năng #7, nghiên cứu
 * 2026-12-12 §3 #7). Logic thuần, dễ unit test; không gọi BFF/Sett.API ở đây.
 *
 * Gộp 3 BFF ĐÃ WIRE, không endpoint mới, không endpoint ghi, không BookingESB:
 * - in-hos-patients: GET /api/sett/in-hos-patients?zyh=…&kh=… ->
 *   InHosPatientQuery (zyh/xm/kh/bqmc/cw/ryrq/zyts + field passthrough
 *   xb/zybz/brxzmc/nl/cyrq; probe live zyh=01000 -> 1 dòng thật).
 * - in-hos-bill-unpaid: GET /api/sett/in-hos-bill-unpaid?zyh=…&kh=… ->
 *   InHosBillUnpaid (probe live zyh=01000 -> [] 0 dòng, 40004 -> rỗng thật).
 * - lis-report: GET /api/sett/lis-report?ywlx=2&zyh=…&kh=… ->
 *   PatientLisReport ywlx=2 (probe live zyh=01000 -> [] "Không tìm thấy
 *   báo cáo xét nghiệm", 40004 -> rỗng thật).
 *
 * Đây là "Tóm tắt hành chính đợt nằm viện" — KHÔNG phải discharge summary
 * lâm sàng: không endpoint nào trả nội dung lâm sàng nội trú (chẩn đoán,
 * điều trị, thuốc trong đợt, ghi chú bác sĩ). Hóa đơn / xét nghiệm chỉ hiện
 * khi BFF trả dòng thật; khi rỗng thì ghi rõ "chưa có", KHÔNG bịa số tiền,
 * KHÔNG hiện 0 ₫ giả thành tiền đã trả. Schema 2 khối đó là passthrough
 * (Sett.API trả `select *`, cột thật chỉ biết khi có dòng) nên bảng hiển
 * thị đúng key/value Sett.API trả về (mẫu dot-6), không hardcode tên cột
 * tiền. Giá trị thô Sett.API giữ nguyên (vd xm còn chữ Trung) — không tự
 * dịch bừa.
 */

import { dedupeRows, normalizeLookupCode, type Row } from './patient-lookup';
import { dynamicColumnKeys } from './dynamic-columns';

/** Một đợt nằm viện sau khi gộp: khung hành chính từ InHosPatientQuery. */
export interface InHosSummaryEntry {
  zyh: string | null;
  xm: string | null;
  kh: string | null;
  /** Khu (bqmc) / giường (cw) — mã thô, vd cw "01". */
  bqmc: string | null;
  cw: string | null;
  /** Ngày nhập viện (ryrq) / ngày ra viện (cyrq), chuỗi naive Sett.API. */
  ryrq: string | null;
  cyrq: string | null;
  /** Số ngày nằm viện (zyts). */
  zyts: number | null;
  /** Giới tính (xb) — mã thô, không dịch. */
  xb: string | null;
  /** Trạng thái nội trú (zybz) — mã thô + nhãn suy ra (xem zybzLabel). */
  zybz: string | null;
  /** Đối tượng (brxzmc), vd "Tu chi tra". */
  brxzmc: string | null;
  /** Tuổi (nl) — chuỗi thô Sett.API, vd "25岁". */
  nl: string | null;
}

/** Lấy giá trị field không phân biệt hoa/thường (Sett.API trả key lẫn lộn). */
function field(row: Row, name: string): unknown {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return undefined;
  const k = Object.keys(row).find((x) => x.toLowerCase() === name.toLowerCase());
  return k ? row[k] : undefined;
}

function asString(v: unknown): string | null {
  if (typeof v === 'string' && v.trim()) return v.trim();
  // dot-1575: số không hữu hạn không phải mã/tên thật ("Infinity"/"NaN").
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

function asNumber(v: unknown): number | null {
  // dot-1575: Infinity lọt qua !isNaN thành queno/zyts/ghf/zlf/tổng phí
  // không hữu hạn ở entry; chỉ số hữu hạn, 0 thật giữ nguyên.
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/**
 * Nhãn trạng thái nội trú (zybz). Chỉ mã "3" đã được probe live xác nhận là
 * đã xuất viện (zyh 01000, cyrq 2024-10-24); mã khác giữ mã thô, không đoán
 * nghĩa — hiển thị "Mã zybz: X (chưa rõ nghĩa)".
 */
export function zybzLabel(zybz: string | null): string {
  // dot-1575: toàn khoảng trắng/object runtime -> '—', không "Mã    /[object Object]".
  if (typeof zybz !== 'string' || zybz.trim() === '') return '—';
  const c = zybz.trim();
  if (c === '3') return 'Đã xuất viện (mã 3)';
  return `Mã ${c} (chưa rõ nghĩa)`;
}

/** Các lần gọi BFF cho 1 mã tra cứu (zyh hoặc kh) — thứ tự = thứ tự khối hiển thị. */
export function summaryCalls(code: string): { section: string; url: string }[] {
  const c = normalizeLookupCode(code);
  const q = (p: Record<string, string>) => new URLSearchParams(p).toString();
  return [
    { section: 'in-hos-patients', url: `/api/sett/in-hos-patients?${q({ zyh: c })}` },
    { section: 'in-hos-patients', url: `/api/sett/in-hos-patients?${q({ kh: c })}` },
    { section: 'in-hos-bill-unpaid', url: `/api/sett/in-hos-bill-unpaid?${q({ zyh: c })}` },
    { section: 'in-hos-bill-unpaid', url: `/api/sett/in-hos-bill-unpaid?${q({ kh: c })}` },
    { section: 'lis-report', url: `/api/sett/lis-report?${q({ ywlx: '2', zyh: c })}` },
    { section: 'lis-report', url: `/api/sett/lis-report?${q({ ywlx: '2', kh: c })}` },
  ];
}

/** Gộp các dòng InHosPatientQuery (zyh + kh có thể trả trùng) thành 1 đợt. */
export function mergeInHosSummary(patients: Row[]): InHosSummaryEntry | null {
  const rows = dedupeRows(patients);
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    zyh: asString(field(row, 'zyh')),
    xm: asString(field(row, 'xm')),
    kh: asString(field(row, 'kh')),
    bqmc: asString(field(row, 'bqmc')),
    cw: asString(field(row, 'cw')),
    ryrq: asString(field(row, 'ryrq')),
    cyrq: asString(field(row, 'cyrq')),
    zyts: asNumber(field(row, 'zyts')),
    xb: asString(field(row, 'xb')),
    zybz: asString(field(row, 'zybz')),
    brxzmc: asString(field(row, 'brxzmc')),
    nl: asString(field(row, 'nl')),
  };
}

/** Nhãn các field hành chính chưa có ở đợt này (hiển thị rõ, không giấu). */
export function summaryMissingLabels(entry: InHosSummaryEntry): string[] {
  entry = (typeof entry === 'object' && entry !== null ? entry : {}) as InHosSummaryEntry;
  const missing: string[] = [];
  if (!entry.bqmc) missing.push('khu');
  if (!entry.cw) missing.push('giường');
  if (!entry.cyrq) missing.push('ngày ra viện');
  if (entry.zyts === null) missing.push('số ngày nằm viện');
  if (!entry.brxzmc) missing.push('đối tượng');
  if (!entry.nl) missing.push('tuổi');
  return missing;
}

/** Cột bảng động = hợp key Sett.API trả về, đã lọc denylist dot-1338. */
export function dynamicColumns(rows: Row[]): string[] {
  return dynamicColumnKeys(rows);
}
