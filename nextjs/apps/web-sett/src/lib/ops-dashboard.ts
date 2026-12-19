/**
 * Dashboard vận hành / Command Center snapshot — logic thuần (dễ unit test).
 * Tính năng #11 (nghiên cứu 2026-12-12 §3 #11). Chỉ gom nhóm dữ liệu THẬT
 * từ 2 BFF ĐÃ WIRE (Sett.API 7002, không cần JWT):
 * - registration: OutPatientRegistrationQuery (mzh/ksmc/ysxm/ghsj/mjzbz/
 *   mjzbzValue/queno) — gọi không lọc, rows=50.
 * - in-hos-patients: InHosPatientQuery (zyh/xm/bqmc/cw/ryrq/cyrq/zyts/zybz)
 *   — gọi không lọc, OrganizeId lấy từ session ở BFF.
 *
 * GIỚI HẠN THẬT (probe live 2026-12-12 qua BFF sau login 1 lần đúng):
 * demo chỉ có 1 ca chờ khám (mzh 2410120860003, Khoa Noi KS01, ghsj
 * 2024-10-12 17:08:11, mjzbzValue "普通门诊" thô, ysxm null) + 1 BN nội trú
 * (zyh 01000, bqmc "Khu 1 Khoa Noi", ryrq 2024-10-16, cyrq 2024-10-24,
 * zyts 8, zybz "3" = đã xuất viện). Không % lấp đầy/giường trống (không
 * endpoint giường trống), không doanh thu, không dự báo — các số đó KHÔNG
 * được tính ở đây, giao diện ghi rõ. Giá trị thô Sett.API giữ nguyên,
 * không tự dịch. Không mock, không hardcode bệnh nhân.
 */

export interface OpdRow {
  mzh?: string | null;
  brxm?: string | null;
  ksmc?: string | null;
  ysxm?: string | null;
  ghsj?: string | null;
  mjzbz?: string | null;
  mjzbzValue?: string | null;
  queno?: number | null;
  /** Đối tượng thanh toán thô (brxzmc) — dùng cho #36, giữ nguyên giá trị Sett.API. */
  brxzmc?: string | null;
}

export interface InHosRow {
  zyh?: string | null;
  xm?: string | null;
  bqmc?: string | null;
  cw?: string | null;
  ryrq?: string | null;
  cyrq?: string | null;
  zyts?: number | null;
  zybz?: string | null;
}

export interface CountGroup {
  label: string;
  count: number;
}

/** Gom nhóm theo 1 khóa, xếp theo số lượng giảm dần rồi tên (vi-VN). */
function validRows<T>(rows: T[]): T[] {
  // dot-1602: entry null/số/chuỗi trong mảng cast thẳng crash field access
  // và bị đếm thành ca/BN giả; chỉ dòng object thật mới đếm.
  return Array.isArray(rows)
    ? rows.filter((r) => typeof r === 'object' && r !== null && !Array.isArray(r))
    : [];
}

export function countBy<T>(rows: T[], keyFn: (r: T) => string): CountGroup[] {
  const map = new Map<string, number>();
  for (const r of validRows(rows)) {
    const raw = typeof keyFn === 'function' ? keyFn(r) : null;
    const k = typeof raw === 'string' && raw.trim() !== '' ? raw : 'Chưa rõ';
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'vi-VN'));
}

function nonEmpty(v: string | null | undefined): string | null {
  // dot-1575: runtime không phải chuỗi (số/object từ API) crash .trim.
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s === '' ? null : s;
}

export function deptLabel(ksmc: string | null | undefined): string {
  return nonEmpty(ksmc) ?? 'Chưa phân khoa';
}

export function doctorLabel(ysxm: string | null | undefined): string {
  return nonEmpty(ysxm) ?? 'Chưa phân bác sĩ';
}

/** Trạng thái đăng ký: nhãn thô mjzbzValue, chưa có thì mã mjzbz, không có nữa thì "Chưa rõ trạng thái". */
export function statusLabel(mjzbzValue: string | null | undefined, mjzbz: string | null | undefined): string {
  return nonEmpty(mjzbzValue) ?? (nonEmpty(mjzbz) ? `Mã ${nonEmpty(mjzbz)}` : 'Chưa rõ trạng thái');
}

export function wardLabel(bqmc: string | null | undefined): string {
  return nonEmpty(bqmc) ?? 'Chưa phân khu';
}

/**
 * Chuyển chuỗi ngày Sett.API ("2024-10-12 17:08:11", naive, giờ VN) thành
 * ms epoch; không đọc được -> null (không đoán). Cùng quy tắc parse như
 * formatDateTimeVi ở money.ts.
 */
export function parseSettDateTime(value: string | null | undefined): number | null {
  if (typeof value !== 'string' || value.trim() === '') return null; // dot-1602: runtime lạ crash .trim
  const s = value.trim();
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

export interface OpdSummary {
  total: number;
  byDept: CountGroup[];
  byDoctor: CountGroup[];
  byStatus: CountGroup[];
  /** Giờ đăng ký sớm nhất / muộn nhất (chuỗi thô Sett.API), null khi không đọc được ngày nào. */
  earliestGhsj: string | null;
  latestGhsj: string | null;
  /** Số ca không đọc được giờ đăng ký (không xếp vào sớm/muộn, không đoán). */
  unknownTimeCount: number;
}

export function summarizeOpd(input: OpdRow[]): OpdSummary {
  const rows = validRows(input);
  let earliest: { ms: number; raw: string } | null = null;
  let latest: { ms: number; raw: string } | null = null;
  let unknownTimeCount = 0;
  for (const r of rows) {
    const ms = parseSettDateTime(r.ghsj);
    if (ms === null) {
      unknownTimeCount += 1;
      continue;
    }
    const raw = typeof r.ghsj === 'string' ? r.ghsj.trim() : '';
    if (!earliest || ms < earliest.ms) earliest = { ms, raw };
    if (!latest || ms > latest.ms) latest = { ms, raw };
  }
  return {
    total: rows.length,
    byDept: countBy(rows, (r) => deptLabel(r.ksmc)),
    byDoctor: countBy(rows, (r) => doctorLabel(r.ysxm)),
    byStatus: countBy(rows, (r) => statusLabel(r.mjzbzValue, r.mjzbz)),
    earliestGhsj: earliest?.raw ?? null,
    latestGhsj: latest?.raw ?? null,
    unknownTimeCount,
  };
}

/** Chỉ mã zybz "3" đã được probe live xác nhận là đã xuất viện (zyh 01000, cyrq 2024-10-24). */
export function isDischarged(zybz: string | null | undefined): boolean {
  return typeof zybz === 'string' && zybz.trim() === '3'; // dot-1575: runtime lạ không crash
}

export type StayBucket = '<3 ngày' | '3–7 ngày' | '>7 ngày' | 'Chưa rõ số ngày';

/** Phân bố số ngày nằm viện zyts: <3 / 3–7 / >7 ngày; zyts null/không phải số -> "Chưa rõ số ngày". */
export function stayBucket(zyts: number | null | undefined): StayBucket {
  if (typeof zyts !== 'number' || !Number.isFinite(zyts)) return 'Chưa rõ số ngày'; // dot-1575: ±Infinity không phải <3/>7 ngày thật
  if (zyts < 3) return '<3 ngày';
  if (zyts <= 7) return '3–7 ngày';
  return '>7 ngày';
}

export const STAY_BUCKET_ORDER: StayBucket[] = ['<3 ngày', '3–7 ngày', '>7 ngày', 'Chưa rõ số ngày'];

export interface InHosSummary {
  total: number;
  /** Đang nằm = zybz khác "3" (gồm cả null — chưa rõ trạng thái vẫn tính là đang nằm trong dữ liệu tra cứu). */
  currentlyIn: number;
  discharged: number;
  /** BN đang nằm theo khu/buồng (bqmc) — chỉ tính BN đang nằm, BN đã xuất viện không chiếm khu nữa. */
  byWard: CountGroup[];
  /** Phân bố số ngày nằm zyts trên TẤT CẢ BN trong dữ liệu (gồm đã xuất viện), xếp theo thứ tự <3 / 3–7 / >7 / chưa rõ. */
  stayDistribution: CountGroup[];
}

export function summarizeInHos(input: InHosRow[]): InHosSummary {
  const rows = validRows(input);
  const currentlyInRows = rows.filter((r) => !isDischarged(r.zybz));
  const discharged = rows.length - currentlyInRows.length;
  const distMap = new Map<StayBucket, number>();
  for (const r of rows) {
    const b = stayBucket(r.zyts);
    distMap.set(b, (distMap.get(b) ?? 0) + 1);
  }
  return {
    total: rows.length,
    currentlyIn: currentlyInRows.length,
    discharged,
    byWard: countBy(currentlyInRows, (r) => wardLabel(r.bqmc)),
    stayDistribution: STAY_BUCKET_ORDER.filter((b) => distMap.has(b)).map((label) => ({
      label,
      count: distMap.get(label) ?? 0,
    })),
  };
}
