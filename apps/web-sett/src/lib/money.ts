/**
 * Tiền tệ / số thập phân vi-VN — bài học xương máu 37.5 → 375 (culture fix
 * D-CULTURE-FIX-001: form POST decimal '37.5' thành 375 khi sai culture).
 * Sett là portal viện phí — mọi số tiền hiển thị PHẢI qua các hàm này, dùng
 * Intl.NumberFormat('vi-VN') (dấu ',' thập phân, dấu '.' phân cách hàng nghìn),
 * KHÔNG tự nối chuỗi, KHÔNG parse bằng parseFloat trên chuỗi vi-VN.
 * Múi giờ: Asia/Ho_Chi_Minh (vi-VN) cho ngày giờ hiển thị.
 */

/** 37.5 -> "37,5"; 15000 -> "15.000". */
export function formatDecimalVi(value: number | null | undefined, fractionDigits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

/** Số tiền VND: 15000 -> "15.000 ₫" (không làm tròn lén — giữ nguyên giá trị). */
export function formatVND(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
}

/** Số lượng / số đếm: 1234567 -> "1.234.567". */
export function formatCountVi(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value);
}

/**
 * Parse chuỗi số người dùng nhập theo vi-VN ("37,5" -> 37.5; "15.000" -> 15000;
 * "37.5" kiểu nhập sai culture -> 37.5, KHÔNG thành 375). Chỉ dùng cho
 * input nhập tay; dữ liệu API đã là number thì dùng trực tiếp, không parse lại.
 */
export function parseDecimalVi(raw: string): number | null {
  const s = raw.trim().replace(/\s/g, '');
  if (!s) return null;
  if (/^-?\d+,\d+$/.test(s)) return Number(s.replace(',', '.'));
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return null;
}

/** Ngày giờ -> "12/10/2024 17:08:11" (Asia/Ho_Chi_Minh, vi-VN).
 * Sett.API trả ngày giờ địa phương KHÔNG kèm múi giờ ("2024-10-12 17:08:11")
 * — chuỗi naive được hiểu là giờ Việt Nam (+07:00), KHÔNG parse thành UTC
 * rồi cộng 7 giờ (sẽ nhảy sang ngày hôm sau). Chuỗi đã có múi giờ (Z/+07:00)
 * thì giữ nguyên. */
export function formatDateTimeVi(value: string | null | undefined): string {
  if (!value) return '—';
  const s = value.trim();
  let d: Date;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(s)) {
    d = new Date(`${s.replace(' ', 'T')}+07:00`);
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?$/.test(s)) {
    d = new Date(`${s}+07:00`);
  } else {
    d = new Date(s);
  }
  if (Number.isNaN(d.getTime())) return value;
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
