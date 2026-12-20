import { decimalValueOf, formatCountVi, formatDecimalVi, hasNonexistentIsoDate } from './money';

/**
 * BookingESB chỉ-đọc — logic thuần (dot-34, user duyệt 2026-12-12:
 * Y028/Y029/Y009 ~16:53 ICT, Y021 ~17:01 ICT — xem
 * booking-esb-probe-report.md). Không gọi Sett.API thật, không gọi BFF.
 *
 * Nguồn tham số (chỉ đọc):
 * ~/workspace/openhis-core/Newtouch.HIS.Sett/Newtouch.Sett.API/Services/BookingService.cs
 * - Y028 BillUnpaidByMzh (dòng 679–701): paradata.mzh; trả cfnm, cfh, cflx,
 *   cflxmc, zje, ksmc, ysmc, klsj. Demo TRỐNG THẬT (4 đơn thuốc đều
 *   cfzt='1' đã thu phí).
 * - Y029 BillItemDetail (dòng 703–737): paradata.PresId bắt buộc (danh sách
 *   cfnm cách nhau bằng dấu phẩy), mzh tùy chọn; trả mz_cfmx.* + cfh/cflx/
 *   cflxmc. Dữ liệu thật đã probe: PresId=100000 -> 1 dòng (yp 00001899,
 *   dj 6.50, sl 1.00, je 6.50, dw 盒).
 * - Y009 Schedule (dòng 344–437): paradata ksrq/jsrq (từ/đến ngày), ks,
 *   ysgh, optype=1 + pagination chuỗi JSON {page, rows, sidx, sord};
 *   sub_msg mang Pagination {page, rows, records}. Demo TRỐNG THẬT (206
 *   dòng lịch trực toàn 2024-10-12 → 2024-11-21, đã qua).
 * - Y021 BookRecord (dòng 441–499): paradata kh/ksrq/jsrq/ks/ys(ysgh)/
 *   yyzt/bookId; trả BookId, yyzt (chữ Việt sẵn: 'Đã đặt hẹn'/'Đã hết
 *   hạn'/'Đã đăng ký'/'Đã hủy đặt hẹn'), OutDate, ks, ys, QueueNo, RegFee,
 *   PayFee, mzh... Demo TRỐNG THẬT (mz_gh_book 0 dòng — đã đối chiếu DB
 *   trực tiếp + probe live 40004).
 */

export type BookingRow = Record<string, unknown>;

/** Đọc field của 1 dòng không phân biệt hoa/thường (Sett.API trả key lẫn lộn). */
export function fieldOf(row: BookingRow, name: string): unknown {
  // dot-1611: entry null/mảng runtime không crash Object.keys.
  if (!row || typeof row !== 'object' || Array.isArray(row)) return undefined;
  const key = Object.keys(row).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? row[key] : undefined;
}

function textOf(row: BookingRow, name: string): string | null {
  const v = fieldOf(row, name);
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function numOf(row: BookingRow, name: string): number | null {
  // dot-1575: chỉ chặn NaN nên Infinity và chuỗi "Infinity"/"1e999" lọt
  // vào unpaidTotal/billItemsTotal thành tổng Infinity. Chỉ số hữu hạn.
  // dot-1664: "0x10"/"1e3" không cộng vào tổng tiền chưa trả giả.
  return decimalValueOf(fieldOf(row, name));
}

/** Mã đơn thuốc (cfnm) của 1 dòng Y028 — khóa để gọi Y029. cfnm có thể là số (probe Y029: cfnm 100000) hoặc chuỗi. */
export function presIdOf(row: BookingRow): string | null {
  const v = fieldOf(row, 'cfnm');
  if (typeof v === 'string' && v.trim()) return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v); // dot-1575: cfnm Infinity/NaN không phải mã đơn thật
  return null;
}

/** Tổng tiền các đơn chưa thanh toán (zje) — số, chưa format. */
export function unpaidTotal(rows: BookingRow[]): number {
  // dot-1633: rows runtime null/không-mảng không crash .reduce.
  return (Array.isArray(rows) ? rows : []).reduce((sum, r) => sum + (numOf(r, 'zje') ?? 0), 0);
}

/** Tổng thành tiền các hạng mục Y029 (je). */
export function billItemsTotal(rows: BookingRow[]): number {
  return (Array.isArray(rows) ? rows : []).reduce((sum, r) => sum + (numOf(r, 'je') ?? 0), 0);
}

/**
 * Giá trị tiền hiển thị (dot-1526 fail-closed, residual dot-1523): gốc
 * RegFee/PayFee/dj/je/zje đều decimal (SettDb.Dec, MzCfmxEntity dj/je
 * decimal) qua SettDb.Read (DBNull -> null) nên giá trị tới web là
 * số/chuỗi số/null/rỗng. Số hữu hạn/chuỗi số (kể cả 0 thật) -> "6,50 ₫"
 * vi-VN; rỗng/toàn khoảng trắng/chữ/object/bool/NaN/Infinity -> '—'
 * (trước đây hiện ô trống/chuỗi thô/"— ₫"/"∞ ₫"). Chỉ hiển thị, không
 * đổi dữ liệu/tổng/write; CSV giữ số thô cho Excel (csv-export.ts).
 */
export function formatBookingMoney(v: unknown): string {
  const n = decimalValueOf(v); // dot-1664: hex/exponent không thành tiền/số giả
  if (n === null) return '—';
  return `${formatDecimalVi(n, 2)} ₫`;
}

/**
 * Số đếm lịch trực hiển thị (dot-1523, residual dot-1516 mobile):
 * TotalNum/YYNum gốc là int (OutBookScheduleVO) nhưng Sett.API Y009
 * select thẳng 2 cột mz_ghpb_schedule qua SettDb.Read (DBNull -> null,
 * còn lại giữ nguyên kiểu DB) và jqGrid gốc Sett.Web so chuỗi '0' nên
 * giá trị tới web có thể là số, chuỗi số, null hoặc chuỗi rỗng.
 * Số/chuỗi số hợp lệ (kể cả 0 thật, khoảng trắng quanh) -> đếm vi-VN
 * như formatStatementValue cũ cho số nguyên; rỗng/toàn khoảng trắng/
 * chữ/object/bool/NaN/Infinity -> '—' fail-closed (trước đây
 * DoctorSchedule hiện ô trống/chuỗi thô, ShiftHandover hiện NaN thô,
 * SettParityPanel hiện trống cho null). dot-1526 dùng chung cho QueueNo
 * (short spGetJZXH, CIS OutpatientRegistVO int) và sl Y029 (mz_cfmx.sl).
 * dot-1531 dùng chung cho cột parity sl/tongSl/refundNum và queno typed
 * number|null (QueueBoard/Kiosk/CashierDesk/phiếu kiosk/câu gọi số);
 * dot-1545 nốt queno residual AdminOps/Ops/RecordSummary/VisitTimeline/
 * UpcomingAppointments/RegistrationSearch (cùng gốc short?/int? nullable,
 * asNumber timeline/upcoming còn lọt Infinity).
 * Không đổi dữ liệu/payload —
 * chỉ hiển thị; CSV lịch trực giữ số thô cho Excel (csv-export.ts).
 */
export function formatCountValue(v: unknown): string {
  const n = decimalValueOf(v); // dot-1664: hex/exponent không thành tiền/số giả
  if (n === null) return '—';
  return Number.isInteger(n) ? formatCountVi(n) : formatDecimalVi(n, 2);
}

/** Ngày hôm nay (yyyy-MM-dd, giờ địa phương) — mặc định lọc lịch trực. */
export function todayStr(d = new Date()): string {
  // dot-1637: Date invalid/runtime lạ thành "NaN-NaN-NaN" làm mặc định
  // lọc lịch trực; fallback hôm nay thật như todayStrVn/csv.
  const safe = d instanceof Date && Number.isFinite(d.getTime()) ? d : new Date();
  const y = String(safe.getFullYear()).padStart(4, '0');
  const m = String(safe.getMonth() + 1).padStart(2, '0');
  const day = String(safe.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Cộng n ngày vào chuỗi yyyy-MM-dd (vd mặc định đến ngày = hôm nay + 30). */
export function addDaysStr(dateStr: string, days: number): string | null {
  // dot-1637: ngày không tồn tại (2026-02-31) tự lăn sang tháng sau,
  // days Infinity/NaN/lẻ thành "NaN-NaN-NaN"/lệch ngày, runtime không
  // phải chuỗi crash .match — fail-closed null như chuỗi sai dạng.
  if (typeof dateStr !== 'string' || !Number.isInteger(days)) return null;
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(0);
  d.setHours(0, 0, 0, 0);
  d.setFullYear(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) {
    return null;
  }
  d.setDate(d.getDate() + days);
  return Number.isFinite(d.getTime()) ? todayStr(d) : null;
}

/** Paradata Y028: chỉ mzh. */
export function buildBillUnpaidParadata(mzh: string): Record<string, unknown> {
  return { mzh: mzh.trim() };
}

/** Paradata Y029: PresId bắt buộc (1 hoặc nhiều cfnm cách nhau bằng dấu phẩy), mzh tùy chọn. */
export function buildBillItemsParadata(presId: string, mzh?: string): Record<string, unknown> {
  const paradata: Record<string, unknown> = { PresId: presId.trim() };
  if (mzh && mzh.trim()) paradata.mzh = mzh.trim();
  return paradata;
}

/** Paradata Y009 optype=1: ksrq/jsrq/ks/ysgh + pagination chuỗi JSON. */
export function buildScheduleParadata(params: {
  fromDate?: string;
  toDate?: string;
  ks?: string;
  ysgh?: string;
  page?: number;
  rows?: number;
}): Record<string, unknown> {
  // dot-1633: page/rows Infinity/lẻ -> pagination JSON null/lẻ xuống
  // gốc; chỉ nguyên >=1 mới thật (cùng chuẩn getBookingSchedule).
  const page = params.page && Number.isInteger(params.page) && params.page >= 1 ? params.page : 1;
  const rows = params.rows && Number.isInteger(params.rows) && params.rows >= 1 ? Math.min(100, params.rows) : 20;
  const paradata: Record<string, unknown> = {
    pagination: JSON.stringify({ page, rows, sidx: '', sord: '' }),
  };
  if (params.fromDate) paradata.ksrq = params.fromDate;
  if (params.toDate) paradata.jsrq = params.toDate;
  if (params.ks) paradata.ks = params.ks;
  if (params.ysgh) paradata.ysgh = params.ysgh;
  return paradata;
}

/** Paradata Y021: kh/ksrq/jsrq/ks/ysgh/yyzt/bookId (đều tùy chọn). */
export function buildBookRecordParadata(params: {
  kh?: string;
  ksrq?: string;
  jsrq?: string;
  ks?: string;
  ysgh?: string;
  yyzt?: string;
  bookId?: string;
}): Record<string, unknown> {
  const paradata: Record<string, unknown> = {};
  if (params.kh) paradata.kh = params.kh;
  if (params.ksrq) paradata.ksrq = params.ksrq;
  if (params.jsrq) paradata.jsrq = params.jsrq;
  if (params.ks) paradata.ks = params.ks;
  if (params.ysgh) paradata.ysgh = params.ysgh;
  if (params.yyzt) paradata.yyzt = params.yyzt;
  if (params.bookId) paradata.bookId = params.bookId;
  return paradata;
}

/** Parse sub_msg Pagination của Y009 optype=1 -> {page, rows, records} hoặc null khi không parse được. */
export function parseSchedulePagination(
  subMsg: string | null | undefined,
): { page: number; rows: number; records: number } | null {
  if (!subMsg) return null;
  try {
    const parsed = JSON.parse(subMsg) as { page?: unknown; rows?: unknown; records?: unknown };
    // dot-1611: page/rows/records Infinity (1e999)/âm/lẻ/0-trang không
    // thành phân trang giả.
    if (
      typeof parsed.page === 'number' && Number.isInteger(parsed.page) && parsed.page >= 1 &&
      typeof parsed.rows === 'number' && Number.isInteger(parsed.rows) && parsed.rows >= 1 &&
      typeof parsed.records === 'number' && Number.isInteger(parsed.records) && parsed.records >= 0
    ) {
      return { page: parsed.page, rows: parsed.rows, records: parsed.records };
    }
    return null;
  } catch {
    return null;
  }
}

/** Ngày OutDate (yyyy-MM-dd) của 1 dòng Y021/Y009, null khi không đọc được. */
export function outDateOf(row: BookingRow): string | null {
  const v = textOf(row, 'OutDate');
  if (!v) return null;
  // dot-1664: "2026-13-40"/"2026-02-31" trước đây thành ngày hẹn thật
  // (so chuỗi còn xếp "sắp tới"); đuôi rác "2026-01-011" bị cắt cụt.
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})(?=$|[T ])/);
  if (!m || hasNonexistentIsoDate(v)) return null;
  return `${m[1]}-${m[2]}-${m[3]}`;
}

/** Ngày yyyy-MM-dd -> "12/10/2024" (chỉ đổi thứ tự, không parse Date — tránh lệch múi giờ). */
export function formatDateVi(value: string | null | undefined): string {
  // dot-1575: toàn khoảng trắng -> '—' (trước trả '' ô trống), runtime
  // không phải chuỗi -> '—' thay vì crash .trim.
  if (typeof value !== 'string' || value.trim() === '') return '—';
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?=$|[T ])/);
  // dot-1664: ngày không tồn tại giữ thô, không format thành ngày giả.
  return m && !hasNonexistentIsoDate(value.trim()) ? `${m[3]}/${m[2]}/${m[1]}` : value.trim();
}

/** 1 bản ghi đặt lịch còn trong tương lai không (OutDate >= hôm nay, so chuỗi yyyy-MM-dd). */
export function isUpcomingBookRecord(row: BookingRow, today: string): boolean {
  const d = outDateOf(row);
  const t = typeof today === 'string' ? today.trim() : '';
  // dot-1664: today hỏng/không tồn tại thì không kết luận sắp tới giả.
  return d !== null && /^\d{4}-\d{2}-\d{2}$/.test(t) && !hasNonexistentIsoDate(t) && d >= t;
}

/** Tách bản ghi đặt lịch thành sắp tới / đã qua (sắp tới lên đầu, theo OutDate tăng dần). */
export function partitionBookRecords(
  rows: BookingRow[],
  today: string,
): { upcoming: BookingRow[]; past: BookingRow[] } {
  const list = (Array.isArray(rows) ? rows : []).filter(
    (r) => typeof r === 'object' && r !== null && !Array.isArray(r),
  );
  const upcoming = list.filter((r) => isUpcomingBookRecord(r, today));
  const past = list.filter((r) => !isUpcomingBookRecord(r, today));
  const byDate = (a: BookingRow, b: BookingRow) => (outDateOf(a) ?? '').localeCompare(outDateOf(b) ?? '');
  upcoming.sort(byDate);
  past.sort((a, b) => byDate(b, a));
  return { upcoming, past };
}
