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
 * `r.xxx ?? '—'` ở component nhận JSON cast thẳng (InHosPatientSearch,
 * RegRecordSearch, RegistrationSearch, dashboard, DrugUsageDictionary)
 * crash React khi runtime là object/array và hiện ô trống khi toàn
 * khoảng trắng; bool/Infinity/NaN thành chữ giả. Chỉ chuỗi có nội dung
 * (giữ nguyên thô, kể cả khoảng trắng quanh như các bản sao cell
 * dot-1575) và số hữu hạn (0 thật giữ "0") mới hiện, còn lại '—'.
 * Chỉ hiển thị, không đổi dữ liệu/payload.
 */
export function formatTextValue(v: unknown): string {
  if (typeof v === 'string') return v.trim() === '' ? '—' : v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '—';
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
