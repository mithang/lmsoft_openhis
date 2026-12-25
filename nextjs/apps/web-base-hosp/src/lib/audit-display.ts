import { formatViDateDisplay, parseViDateToIso } from './culture';

/**
 * dot-2678 (review124 slice6, X-23 cột audit hiển thị): hiển thị
 * audit dùng chung cho 5 bề mặt chuyên biệt ngoài BaseCrudClient
 * (Role/ModuleButton/OrganizeLookup/Consult/ProjectMx). Trước đây
 * mỗi nơi một kiểu: mã audit rỗng hiện trắng (Role/ModuleButton),
 * ngày cắt tiền tố thô `slice(0, 10)` hiện cả 2026-02-30 không tồn
 * tại (ModuleButton/OrganizeLookup), thời gian tạo ISO thô
 * (Consult/ProjectMx) khác BaseCrud dd/MM/yyyy HH:mm:ss.
 * Senior tự approve: mã rỗng/trắng/sai kiểu -> '—' như BaseCrud;
 * ngày qua culture fail-closed (ngày thật mới hiện dd/MM/yyyy,
 * hỏng -> '—', tiền lệ Role dot-2539, formatter gốc "date" Y-m-d);
 * thời gian giữ giờ dd/MM/yyyy HH:mm:ss như BaseCrud, nửa đêm
 * hoặc không có giờ -> chỉ ngày. Chỉ hiển thị, không đổi payload/
 * nhãn/thứ tự cột/nghiệp vụ.
 */

export function auditCodeDisplay(raw: unknown): string {
  if (typeof raw !== 'string') return '—';
  const s = raw.trim();
  return s ? s : '—';
}

export function auditDateDisplay(raw: unknown): string {
  return formatViDateDisplay(raw);
}

export function auditDateTimeDisplay(raw: unknown): string {
  const iso = parseViDateToIso(raw);
  if (!iso) return '—';
  const [y, mo, d] = iso.split('-');
  const date = `${d}/${mo}/${y}`;
  // parseViDateToIso đã validate ngày thật + giờ trong miền; ở đây
  // chỉ trích giờ để hiển thị (ISO [T ]HH:mm[:ss] hoặc vi-VN kèm giờ).
  const s = typeof raw === 'string' ? raw.trim() : '';
  const time =
    /(?:[T ])(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(s) ??
    / (\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (!time) return date;
  const hh = time[1].padStart(2, '0');
  const mm = time[2];
  const ss = time[3] ?? '00';
  if (hh === '00' && mm === '00' && ss === '00') return date;
  return `${date} ${hh}:${mm}:${ss}`;
}
