/**
 * Tiền tệ / số thập phân vi-VN — bài học xương máu 37.5 → 375 (culture fix
 * D-CULTURE-FIX-001: form POST decimal '37.5' thành 375 khi sai culture).
 * Sett là portal viện phí — mọi số tiền hiển thị PHẢI qua các hàm này, dùng
 * Intl.NumberFormat('vi-VN') (dấu ',' thập phân, dấu '.' phân cách hàng nghìn),
 * KHÔNG tự nối chuỗi, KHÔNG parse bằng parseFloat trên chuỗi vi-VN.
 * Múi giờ: Asia/Ho_Chi_Minh (vi-VN) cho ngày giờ hiển thị.
 */

// dot-1575 residual dot-1561: gốc money chỉ chặn NaN nên Infinity hiện
// "∞"/"∞ ₫" ở mọi caller chưa guard riêng (RegRecord ghf/zlf, ChargeItem
// dj/zfbl, RecordSummary/VisitTimeline/Ops/AdminOps/InHos zyts...), và
// runtime không phải số (bool/array/chuỗi qua cast) bị Intl ép kiểu thành
// số giả (true -> 1, [] -> 0). Fail-closed tại gốc: chỉ số hữu hạn mới
// format, 0 thật giữ nguyên; còn lại -> '—'. Chỉ hiển thị, không đổi amount.
function finiteOrNull(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** 37.5 -> "37,5"; 15000 -> "15.000". */
export function formatDecimalVi(value: number | null | undefined, fractionDigits = 2): string {
  const n = finiteOrNull(value);
  if (n === null) return '—';
  // fractionDigits runtime lạ (NaN/Infinity/âm/>100) làm Intl ném RangeError.
  const digits =
    typeof fractionDigits === 'number' && Number.isFinite(fractionDigits)
      ? Math.min(100, Math.max(0, Math.trunc(fractionDigits)))
      : 2;
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

/** Số tiền VND: 15000 -> "15.000 ₫" (không làm tròn lén — giữ nguyên giá trị). */
export function formatVND(value: number | null | undefined): string {
  const n = finiteOrNull(value);
  if (n === null) return '—';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n);
}

/** Số lượng / số đếm: 1234567 -> "1.234.567". */
export function formatCountVi(value: number | null | undefined): string {
  const n = finiteOrNull(value);
  if (n === null) return '—';
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(n);
}

/**
 * Parse chuỗi số người dùng nhập theo vi-VN ("37,5" -> 37.5; "15.000" -> 15000;
 * "37.5" kiểu nhập sai culture -> 37.5, KHÔNG thành 375). Chỉ dùng cho
 * input nhập tay; dữ liệu API đã là number thì dùng trực tiếp, không parse lại.
 */
export function parseDecimalVi(raw: string): number | null {
  // dot-1575: runtime không phải chuỗi -> null thay vì crash .trim;
  // chuỗi số quá dài tràn thành Infinity -> null, không trả số không hữu hạn.
  if (typeof raw !== 'string') return null;
  const s = raw.trim().replace(/\s/g, '');
  if (!s) return null;
  let n: number;
  if (/^-?\d+,\d+$/.test(s)) n = Number(s.replace(',', '.'));
  else if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) n = Number(s.replace(/\./g, '').replace(',', '.'));
  else if (/^-?\d+(\.\d+)?$/.test(s)) n = Number(s);
  else return null;
  return Number.isFinite(n) ? n : null;
}

/**
 * Ô chữ/mã/tên hiển thị (dot-1590, residual dot-1575): render typed
 * `r.xxx ?? '—'` ở component nhận JSON cast thẳng (dashboard, DrugUsageDictionary)
 * crash React khi runtime là object/array và hiện ô trống khi toàn
 * khoảng trắng; bool/Infinity/NaN thành chữ giả. Chỉ chuỗi có nội dung
 * và số hữu hạn (0 thật giữ "0") mới hiện, còn lại '—'.
 * dot-1909 (ghi chú verify dot-1901): caller đều là ô hiển thị/khóa
 * React/so '—' trên dòng thô chưa qua lớp trim (dashboard/OpsDashboard
 * zybz, search typed, Queue/Cashier, chon-co-so) — không caller nào
 * cần giữ đệm trắng có chủ đích, nên trim hai đầu như bffKeyText/
 * flagLabel/zybzLabel anh em; khoảng trắng trong giữ nguyên.
 * Chỉ hiển thị, không đổi dữ liệu/payload.
 */
export function formatTextValue(v: unknown): string {
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '—';
}

/**
 * dot-1664: JS Date tự lăn ngày không tồn tại sang tháng sau
 * ("2026-02-31" -> 03/03) nên ngày vào/ra viện, đăng ký, ngày sinh,
 * snapshot hỏng hiện thành ngày thật khác. Chỉ tiền tố ISO
 * yyyy-MM-dd (kết thúc hoặc theo sau T/khoảng trắng) mới kiểm tra lịch
 * thật (kể cả năm nhuận); chuỗi khác giữ nguyên cách parse cũ.
 */
export function hasNonexistentIsoDate(value: string): boolean {
  const m = typeof value === 'string' ? value.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?=$|[T ])/) : null;
  if (!m) return false;
  const y = Number(m[1]); const mo = Number(m[2]); const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1) return true;
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1] as number;
  return d > days;
}

/** dot-1675: giờ 24:00 JS lăn sang 00:00 hôm sau (.NET DateTime không
 * bao giờ phát 24:00), ngày yyyy/MM/dd không tồn tại lăn tháng như ISO,
 * và dd/MM/yyyy bị JS parse kiểu Mỹ MM/dd (12/10 -> 10/12) — cả ba đều
 * thành ngày/giờ thật khác. Nhận diện để caller giữ thô/null fail-closed;
 * hasNonexistentIsoDate giữ nguyên ngữ nghĩa ISO (test dot-1664). */
export function hasRollingSettDateTime(value: string): boolean {
  if (typeof value !== 'string') return false;
  const s = value.trim();
  const slashYmd = s.match(/^(\d{4})\/(\d{2})\/(\d{2})(?=$|[T ])/);
  if (slashYmd && hasNonexistentIsoDate(`${slashYmd[1]}-${slashYmd[2]}-${slashYmd[3]}`)) return true;
  if (/^\d{2}\/\d{2}\/\d{4}(?=$|[T ])/.test(s)) return true;
  const time = s.match(/^\d{4}[-/]\d{2}[-/]\d{2}[T ](\d{2}):\d{2}/);
  return time !== null && Number(time[1]) > 23;
}

/** dot-1675: tham số trang/số đếm query chỉ nguyên thập phân thuần —
 * Number() nhận "0x10"->16/"1e2"->100 thành trang giả (cùng lớp hex/
 * exponent tiền dot-1664); nguyên thật (kể cả 0/âm/007) giữ để caller
 * tự clamp/throw như cũ, chuỗi khổng lồ quá safe-integer về fallback. */
export function intParamOf(raw: string | null | undefined, fallback: number): number {
  if (typeof raw !== 'string') return fallback;
  const s = raw.trim();
  if (!/^-?\d+$/.test(s)) return fallback;
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : fallback;
}

/**
 * Parse ngày/giờ Sett.API thành ms epoch dùng chung (naive = +07:00 như
 * formatDateTimeVi); ngày không tồn tại/không parse được -> null, không
 * lăn tháng, không đoán. dot-1664 gom 4 bản sao dept-waiting/ops/visit/
 * queue (bản queue còn parse naive theo múi giờ máy, lệch khi trộn Z).
 */
export function parseSettDateTimeMs(value: string | null | undefined): number | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const s = value.trim();
  if (hasNonexistentIsoDate(s) || hasRollingSettDateTime(s)) return null; // dot-1675: 24:00/slash không lăn ngày
  let d: Date;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(s)) {
    d = new Date(`${s.replace(' ', 'T')}+07:00`);
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?$/.test(s)) {
    d = new Date(`${s}+07:00`);
  } else {
    d = new Date(s);
  }
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

/**
 * dot-1664: chuỗi số từ API decimal/int gốc chỉ có dạng thập phân;
 * Number() còn nhận "0x10"->16, "0b101"->5, "1e3"->1000 thành tiền/số
 * đếm/tổng giả. Chỉ số hữu hạn hoặc chuỗi thập phân thuần mới thật.
 */
export function decimalValueOf(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const s = value.trim();
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export type SettNumberFieldErrorKind =
  | 'format' | 'nonnegative' | 'integer' | 'int32' | 'decimal-max';

/** decimal.MaxValue .NET — trần Dec/decimal.TryParse ở ParityService. */
const DECIMAL_MAX_TEXT = '79228162514264337593543950335';

/**
 * dot-2096 (verify91, residual dot-2095): SettParityPanel trước đây chỉ
 * decimalValueOf + không âm cho MỌI field number nên field int gốc
 * (jsnm/expectedjsnm/patid/cxzyjfbbh/refundNum/zh/year/month qua
 * int.TryParse ParityService; zcs/sycs số lần, qsfph/jsfph/dqfph số
 * hóa đơn) gõ 1.5/2147483648 vẫn qua rồi backend bind int lỗi/trả
 * "Thiếu jsnm" mờ, còn tiền/tỷ lệ decimal (zfje/price/bl/bxbl/
 * total_amount qua Dec/decimal.TryParse) gõ vượt decimal.MaxValue
 * thì Dec lặng lẽ về mặc định 0/tổng cũ — ghi sai tiền thay vì lỗi.
 * Phân loại bằng step khai ở page: '1' = int32, 'any' = decimal.
 * Payload Sett gửi chuỗi thô (không Number(v) như PDS/Base) nên so
 * trần bằng chuỗi chính xác, không chặn precision: 123456789.123456789
 * backend decimal parse nguyên vẹn vẫn qua. Giữ semantics cũ: thập
 * phân thuần (hex/scientific chặn như dot-1675), không âm, tiền lẻ
 * .5/5./+3 hợp lệ; riêng int, '5.0' chặn vì int.TryParse chuỗi thô
 * không nhận dấu chấm. Rỗng = null (required xử lý riêng ở panel).
 */
export function settNumberFieldErrorKind(
  step: string | undefined,
  value: string,
): SettNumberFieldErrorKind | null {
  if (typeof value !== 'string') return 'format';
  const s = value.trim();
  if (s === '') return null;
  const m = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))$/.exec(s);
  if (!m) return 'format';
  const intPart = (m[2] ?? '0').replace(/^0+/, '') || '0';
  const fracPart = m[3] ?? m[4] ?? '';
  const isZero = intPart === '0' && !/[1-9]/.test(fracPart);
  if (m[1] === '-' && !isZero) return 'nonnegative';
  if (step === '1') {
    if (m[3] !== undefined || m[4] !== undefined) return 'integer';
    if (intPart.length > 10 || (intPart.length === 10 && intPart > '2147483647')) {
      return 'int32';
    }
    return null;
  }
  if (
    intPart.length > DECIMAL_MAX_TEXT.length ||
    (intPart.length === DECIMAL_MAX_TEXT.length &&
      (intPart > DECIMAL_MAX_TEXT ||
        (intPart === DECIMAL_MAX_TEXT && /[1-9]/.test(fracPart))))
  ) {
    return 'decimal-max';
  }
  return null;
}

/** Ngày giờ -> "12/10/2024 17:08:11" (Asia/Ho_Chi_Minh, vi-VN).
 * Sett.API trả ngày giờ địa phương KHÔNG kèm múi giờ ("2024-10-12 17:08:11")
 * — chuỗi naive được hiểu là giờ Việt Nam (+07:00), KHÔNG parse thành UTC
 * rồi cộng 7 giờ (sẽ nhảy sang ngày hôm sau). Chuỗi đã có múi giờ (Z/+07:00)
 * thì giữ nguyên. */
export function formatDateTimeVi(value: string | null | undefined): string {
  // dot-1575: chuỗi toàn khoảng trắng trước đây trả nguyên (ô trống),
  // runtime không phải chuỗi crash .trim -> '—'. Chuỗi có nội dung nhưng
  // không parse được vẫn giữ thô như cũ (không bịa ngày).
  if (typeof value !== 'string' || value.trim() === '') return '—';
  const s = value.trim();
  // dot-1664: ngày không tồn tại giữ thô như chuỗi không parse được,
  // không hiện ngày lăn tháng giả.
  if (hasNonexistentIsoDate(s) || hasRollingSettDateTime(s)) return s; // dot-1675
  let d: Date;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(s)) {
    d = new Date(`${s.replace(' ', 'T')}+07:00`);
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?$/.test(s)) {
    d = new Date(`${s}+07:00`);
  } else {
    d = new Date(s);
  }
  if (Number.isNaN(d.getTime())) return s;
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d);
}
