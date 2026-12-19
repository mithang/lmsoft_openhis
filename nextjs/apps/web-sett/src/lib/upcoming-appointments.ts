/**
 * Lịch khám sắp tới + nhắc hẹn (chỉ xem) — tính năng #10, nghiên cứu
 * 2026-12-12 §3 #10. Logic thuần, dễ unit test; không gọi BFF/Sett.API ở đây.
 *
 * Dữ liệu THẬT qua CHỈ 1 BFF đã wire (không BFF mới, không endpoint mới,
 * không endpoint ghi, không BookingESB):
 * - registration: GET /api/sett/registration?q=… -> OutPatientRegistrationQuery
 *   (ksmc/ysxm/queno/mjzbz/mjzbzValue/brxzmc/ghsj; mặc định jiuzhenbz="1"
 *   chờ khám; probe live q=2410120860003 -> 1 dòng thật "A Binh", Khoa Noi,
 *   queno 3, ghsj 2024-10-12 17:08:11; q=10000 -> 0 dòng vì keyword không
 *   khớp kh — nên vẫn cần 2 pha như lib/visit-timeline.ts: pha 1 reg-record
 *   theo kh/mzh lấy các mzh, pha 2 registration theo từng mzh).
 *
 * "Sắp tới" = ghsj parse được và > thời điểm tra cứu (parseVisitDate của
 * visit-timeline.ts, giờ naive hiểu là +07:00). Sắp xếp gần nhất lên đầu.
 * Dữ liệu demo chỉ có 1 lần đăng ký chờ khám duy nhất (mzh 2410120860003,
 * ghsj 2024-10-12 — ĐÃ QUA) nên danh sách sắp tới trên demo RỖNG THẬT:
 * component hiển thị đúng trạng thái rỗng + giải thích vì sao rỗng từ chính
 * kết quả tra cứu (số lần đăng ký tìm thấy, ngày gần nhất đã qua) — KHÔNG
 * bịa lịch khám tương lai, KHÔNG mock production. Ghsj không parse được
 * xếp riêng mục "không xác định được ngày" (không đoán tương lai/quá khứ).
 * Giá trị thô Sett.API giữ nguyên (vd mjzbzValue có thể còn chữ Trung) —
 * không tự dịch bừa.
 *
 * BỊ CHẶN (ghi rõ trên giao diện, không làm giả): nhắc hẹn tự động
 * SMS/email/push (không endpoint gửi tin — xem lib/blocked.ts id
 * 'sett-reminder') + hủy/đổi lịch là ghi (sett-register BLOCKED-NO-API).
 */

import { parseVisitDate } from './visit-timeline';
import type { Row } from './patient-lookup';

/** Một lịch khám sau khi chuẩn hóa từ 1 dòng registration. */
export interface UpcomingAppointment {
  mzh: string | null;
  kh: string | null;
  /** Họ tên: brxm (registration). */
  name: string | null;
  blh: string | null;
  /** Ngày/giờ khám: ghsj thô (Sett.API, giờ Việt Nam, không kèm múi giờ). */
  visitDate: string | null;
  /** ghsj parse được (ms epoch) — null khi không parse được. */
  visitMs: number | null;
  ksmc: string | null;
  ysxm: string | null;
  queno: number | null;
  /** Loại khám / trạng thái đăng ký: mã mjzbz + giá trị thô mjzbzValue. */
  mjzbz: string | null;
  mjzbzValue: string | null;
  brxzmc: string | null;
  /** Trạng thái chờ khám (jiuzhenbz, mã thô) + giá trị thô nếu có. */
  jiuzhenbz: string | null;
  jiuzhenbzValue: string | null;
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

/** Chuẩn hóa 1 dòng registration thành lịch khám (không lọc tương lai ở đây). */
export function toUpcomingAppointment(row: Row): UpcomingAppointment {
  const visitDate = asString(field(row, 'ghsj'));
  return {
    mzh: asString(field(row, 'mzh')),
    kh: asString(field(row, 'kh')),
    name: asString(field(row, 'brxm')),
    blh: asString(field(row, 'blh')),
    visitDate,
    visitMs: parseVisitDate(visitDate),
    ksmc: asString(field(row, 'ksmc')),
    ysxm: asString(field(row, 'ysxm')),
    queno: asNumber(field(row, 'queno')),
    mjzbz: asString(field(row, 'mjzbz')),
    mjzbzValue: asString(field(row, 'mjzbzValue')),
    brxzmc: asString(field(row, 'brxzmc')),
    jiuzhenbz: asString(field(row, 'jiuzhenbz')),
    jiuzhenbzValue: asString(field(row, 'jiuzhenbzValue')),
  };
}

/** Khóa dedupe: mzh; dòng không có mzh thì khóa riêng theo kh + ngày khám. */
export function appointmentKeyOf(row: Row): string {
  const mzh = asString(field(row, 'mzh'));
  if (mzh) return `mzh:${mzh}`;
  const kh = asString(field(row, 'kh')) ?? '';
  const d = asString(field(row, 'ghsj')) ?? '';
  return `nokey:${kh}|${d}`;
}

export interface PartitionedAppointments {
  /** Lịch sắp tới (ghsj > now), gần nhất lên đầu. */
  upcoming: UpcomingAppointment[];
  /** Đăng ký đã qua (ghsj <= now), lần gần nhất lên đầu. */
  past: UpcomingAppointment[];
  /** Đăng ký có ghsj nhưng không parse được — không đoán tương lai/quá khứ. */
  unknown: UpcomingAppointment[];
}

/**
 * Lọc + dedupe + sắp xếp các dòng registration thành lịch sắp tới.
 * Dedupe theo mzh, giữ lần có ghsj sớm nhất (lần khám gần nhất của mã đó);
 * dòng không có mzh giữ riêng theo kh + ghsj.
 */
export function partitionAppointments(rows: Row[], nowMs: number = Date.now()): PartitionedAppointments {
  const byKey = new Map<string, UpcomingAppointment>();
  const now = typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (typeof row !== 'object' || row === null || Array.isArray(row)) continue;
    const key = appointmentKeyOf(row);
    const appt = toUpcomingAppointment(row);
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, appt);
      continue;
    }
    // Giữ lần sớm nhất (gần nhất) cho cùng mã; lần không parse được nhường lần parse được.
    if (appt.visitMs !== null && (prev.visitMs === null || appt.visitMs < prev.visitMs)) {
      byKey.set(key, appt);
    }
  }
  const out: PartitionedAppointments = { upcoming: [], past: [], unknown: [] };
  for (const appt of byKey.values()) {
    if (appt.visitMs === null) out.unknown.push(appt);
    else if (appt.visitMs > now) out.upcoming.push(appt);
    else out.past.push(appt);
  }
  out.upcoming.sort((a, b) => (a.visitMs ?? 0) - (b.visitMs ?? 0));
  out.past.sort((a, b) => (b.visitMs ?? 0) - (a.visitMs ?? 0));
  return out;
}

/** Số ngày nguyên từ now tới lịch khám (làm tròn xuống; 0 = trong hôm nay). */
export function daysUntil(visitMs: number, nowMs: number): number {
  if (!Number.isFinite(visitMs) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, Math.floor((visitMs - nowMs) / 86_400_000));
}

/** Nhãn các field chưa có ở lịch khám này (hiển thị rõ, không giấu). */
export function upcomingMissingLabels(entry: UpcomingAppointment): string[] {
  entry = (typeof entry === 'object' && entry !== null ? entry : {}) as UpcomingAppointment;
  const missing: string[] = [];
  if (!entry.ksmc) missing.push('khoa');
  if (!entry.ysxm) missing.push('bác sĩ');
  if (entry.queno === null) missing.push('số thứ tự');
  if (!entry.mjzbzValue && !entry.mjzbz) missing.push('loại khám / trạng thái đăng ký');
  if (!entry.brxzmc) missing.push('loại đối tượng');
  return missing;
}
