import { parseViDecimalText } from './decimal-precision';

/**
 * dot-2539 (review80 slice3, X-11 culture vi-VN): ngày dd/MM/yyyy
 * parity gốc — Program.cs HOSP.Web đặt culture vi-VN (binding ngày
 * dd/MM/yyyy) và ViDateTimeJsonConverter HOSP.API thử dd/MM/yyyy
 * trước ISO rồi mới US MM/dd/yyyy.
 *
 * Phía Next input type=date chỉ nhận yyyy-MM-dd. Trước đây
 * dateInputValue giữ nguyên chuỗi không phải tiền tố ISO (vd
 * '02/01/1990' nạp vào input date hiện trống nhưng state vẫn giữ,
 * submit gửi nguyên chuỗi mơ hồ) và cắt 10 ký tự đầu bất kể ngày
 * có tồn tại ('2026-02-30' qua required rồi gửi backend). Nay
 * parse fail-closed tại đây:
 * - Nhận ISO yyyy-MM-dd (kèm giờ [T ]HH:mm[:ss[.frac]] hợp lệ,
 *   dạng GetFormJson/API trả) và dd/MM/yyyy (d/M/yyyy, kèm giờ
 *   tùy chọn — đúng họ format đầu của converter gốc).
 * - Ngày phải tồn tại thật trên lịch (29/02 chỉ năm nhuận),
 *   giờ/phút/giây trong miền; năm 0001-9999.
 * - KHÔNG đoán US MM/dd: '01/13/2026' trả '' thay vì lặng lẽ
 *   hiểu 13/01 như fallback cuối của converter — giao diện
 *   vi-VN không sinh dạng US, đoán là ghi sai ngày.
 * - Còn lại (object/bool/số/rác) -> '' như thiếu dữ liệu.
 * Thuần, để test khóa ma trận ngày.
 */

function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1];
}

function isRealTime(hh?: string, mm?: string, ss?: string): boolean {
  if (hh === undefined) return true;
  return Number(hh) <= 23 && Number(mm) <= 59 && (ss === undefined || Number(ss) <= 59);
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Chuỗi ngày gốc/API -> 'yyyy-MM-dd' cho input date, hỏng -> ''. */
export function parseViDateToIso(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/.exec(s);
  if (iso) {
    const [, y, mo, d, hh, mm, ss] = iso;
    return isRealCalendarDate(Number(y), Number(mo), Number(d)) && isRealTime(hh, mm, ss)
      ? `${y}-${mo}-${d}`
      : '';
  }
  const vi = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: (\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
  if (vi) {
    const [, d, mo, y, hh, mm, ss] = vi;
    return isRealCalendarDate(Number(y), Number(mo), Number(d)) && isRealTime(hh, mm, ss)
      ? `${y}-${pad2(Number(mo))}-${pad2(Number(d))}`
      : '';
  }
  return '';
}

/** Hiển thị dd/MM/yyyy từ ngày thật; hỏng/thiếu -> '—' (không bịa 30/02). */
export function formatViDateDisplay(raw: unknown): string {
  const iso = parseViDateToIso(raw);
  if (!iso) return '—';
  const [y, mo, d] = iso.split('-');
  return `${d}/${mo}/${y}`;
}

/**
 * dot-2544 (review82 slice2, X-11 residual formatCellValue): hiển
 * thị tiền/giá/số lượng vi-VN tại app, KHÔNG sửa packages/i18n
 * dùng chung (11 portal). Residual của formatCellValue/formatNumber
 * dùng chung: Intl.NumberFormat('vi-VN') mặc định tối đa 3 chữ số
 * thập phân nên giá/liều 4+ chữ số bị làm tròn lặng lẽ
 * ('1234.5678' -> '1.234,568'), chuỗi thập phân ở khóa ngoài regex
 * tiền/số lượng dùng chung (zfbl/jl/kcyjz/mzcls của base-hosp)
 * hiện dấu chấm thô, chuỗi dài qua Number() mất chữ số. Ở đây
 * canonical hóa bằng parseViDecimalText (parity DecimalModelBinder
 * dot-2539, fail-closed) rồi nhóm nghìn '.' + thập phân ',' trên
 * chuỗi, giữ nguyên mọi chữ số, không qua Number/Intl. Chỉ hiển
 * thị/preload ô nhập — submit vẫn canonical -> Number JSON như cũ
 * (fieldSubmitValue), giá trị upstream không đổi.
 */
/** Canonical dot (có thể exponent) -> chuỗi thập phân phẳng. */
function expandExponent(canonical: string): string {
  const m = /^([+-]?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(canonical);
  if (!m) return canonical;
  const [, sign, intPart, fracPart = '', expPart] = m;
  if (expPart === undefined) return canonical;
  const exp = Number(expPart);
  // Exponent cực đoan từ dữ liệu hỏng không được nở thành chuỗi
  // khổng lồ treo render; ngoài miền decimal gốc (~1e28) giữ nguyên.
  if (!Number.isSafeInteger(exp) || Math.abs(exp) > 100) return canonical;
  const digits = intPart + fracPart;
  const point = intPart.length + exp;
  const flat =
    point <= 0
      ? `0.${'0'.repeat(-point)}${digits}`
      : point >= digits.length
        ? `${digits}${'0'.repeat(point - digits.length)}`
        : `${digits.slice(0, point)}.${digits.slice(point)}`;
  return `${sign}${flat}`;
}

function groupViDecimal(canonical: string, groupThousands = true): string {
  const flat = expandExponent(canonical);
  const neg = flat.startsWith('-');
  const [intRaw, fracPart] = (neg ? flat.slice(1) : flat).split('.');
  const intPart = intRaw.replace(/^0+(?=\d)/, '');
  const grouped = groupThousands
    ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    : intPart;
  const isZero = /^0+$/.test(intPart) && (!fracPart || /^0+$/.test(fracPart));
  return `${neg && !isZero ? '-' : ''}${grouped}${fracPart ? `,${fracPart}` : ''}`;
}

/** Số tiền/giá/số lượng -> '1.234.567,89'; hỏng/thiếu/sai kiểu -> '—'. */
export function formatViDecimalDisplay(raw: unknown): string {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? groupViDecimal(String(raw)) : '—';
  }
  if (typeof raw !== 'string') return '—';
  const canonical = parseViDecimalText(raw);
  return canonical === null ? '—' : groupViDecimal(canonical);
}

/**
 * Preload ô nhập số: hợp lệ hiện thập phân phẩy vi-VN nhưng KHÔNG
 * nhóm nghìn — '10.000' nạp lại qua binder dot-first (dot-2539)
 * thành 10 chứ không phải 10000, nhóm nghìn ở ô nhập sẽ ghi sai
 * giá/số lượng nguyên khi lưu không sửa. Nhóm nghìn chỉ ở hiển
 * thị đọc (formatViDecimalDisplay, không parse lại); người dùng
 * gõ tay '1.234,56' vẫn được parse đúng. Chuỗi rác giữ nguyên văn
 * để guard chặn kèm nhãn thay vì lặng lẽ thành rỗng rồi omit
 * field khi lưu; sai kiểu/thiếu -> ''.
 */
export function formatViDecimalInput(raw: unknown): string {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? groupViDecimal(String(raw), false) : '';
  }
  if (typeof raw !== 'string') return '';
  const canonical = parseViDecimalText(raw);
  return canonical === null ? raw.trim() : groupViDecimal(canonical, false);
}

/**
 * Khóa số thật của web-base-hosp (field type 'number' trong các
 * config + tỉ lệ YBBL fyxe/cxbl + giá cbj): cột suy diễn/detail/
 * search không biết type field nên tra tập này; mã/cờ/loại
 * (gmlbz/xmlx/zt/ypCode...) cố ý không có để không nhóm nghìn mã.
 */
const BASE_HOSP_DECIMAL_KEYS = new Set([
  'bzs', 'cbj', 'cxbl', 'cxjje', 'dcxl', 'dj', 'duration', 'dwjls',
  'fyxe', 'jl', 'jlfwjs', 'jlfwks', 'kcyjz', 'lsj', 'mbxl', 'mrjl',
  'mzcls', 'pcfwjs', 'pcfwks', 'pfj', 'px', 'sl', 'sn', 'xj',
  'xtsfxm_duration', 'zfbl', 'zxcs', 'zxzq', 'zycls', 'DDDnum',
]);

/**
 * Ô số theo khóa -> vi-VN (hỏng/thiếu/bool tại khóa số -> '—'
 * fail-closed, không Có/Không giả); khóa không phải số của app ->
 * null để caller fallback formatCellValue (nhãn trạng thái/mã giữ
 * nguyên hành vi cũ).
 */
export function formatViDecimalCell(raw: unknown, key?: string): string | null {
  if (!key || !BASE_HOSP_DECIMAL_KEYS.has(key)) return null;
  return formatViDecimalDisplay(raw);
}
