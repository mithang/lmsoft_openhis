import { deptLabel, groupQueueByDept } from './queue-board';
import type { QueueRow } from './queue-board';

/**
 * #34 "Khoa đang khám hôm nay" — gom hàng đợi chờ khám theo khoa (pure, dễ unit test).
 * Dữ liệu THẬT từ cùng BFF /api/sett/registration đã wire cho #3
 * (Sett.API 7002 OutPatientRegistrationQuery); không endpoint mới, không mock,
 * không hardcode bệnh nhân. Chỉ liệt kê khoa ĐANG CÓ BN CHỜ — khoa không có
 * ca chờ thì không xuất hiện (không có danh sách khoa đầy đủ).
 */

export interface DeptWaitingRow {
  /** Tên khoa (ksmc), hoặc "Chưa phân khoa" khi dữ liệu thiếu ksmc. */
  dept: string;
  /** Số ca đang chờ khám của khoa. */
  waitingCount: number;
  /** Giờ đăng ký (ghsj) sớm nhất trong khoa — chuỗi thô Sett.API, null khi không có ghsj nào parse được. */
  earliestGhsj: string | null;
}

/** Parse ghsj thô ("2024-10-12 17:08:11", giờ địa phương không kèm múi giờ)
 * thành timestamp; trả null khi không parse được. */
export function parseGhsj(value: string | null | undefined): number | null {
  const s = typeof value === 'string' ? value.trim() : ''; // dot-1575: runtime lạ không crash
  if (s === '') return null;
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

/** Gom các dòng hàng đợi theo khoa: số ca chờ + giờ đăng ký sớm nhất mỗi khoa.
 * Khoa xếp theo tên (vi-VN) — thứ tự của groupQueueByDept. */
export function groupDeptWaiting(rows: QueueRow[]): DeptWaitingRow[] {
  return groupQueueByDept(rows).map((g) => {
    let earliest: { ghsj: string; ts: number } | null = null;
    for (const r of g.rows) {
      const ts = parseGhsj(r.ghsj);
      if (ts === null) continue;
      if (earliest === null || ts < earliest.ts) {
        earliest = { ghsj: r.ghsj as string, ts };
      }
    }
    return {
      dept: g.dept,
      waitingCount: g.rows.length,
      earliestGhsj: earliest?.ghsj ?? null,
    };
  });
}

/** Lọc client-side các dòng hàng đợi theo đúng 1 khoa (so khớp deptLabel của
 * ksmc, không phân biệt hoa thường, bỏ khoảng trắng thừa). Khoa rỗng -> trả
 * nguyên danh sách. Dùng cho /hang-doi-kham?khoa=<tên khoa>. */
export function filterQueueRowsByDept<T extends QueueRow>(rows: T[], dept: string): T[] {
  const list = Array.isArray(rows)
    ? rows.filter((r) => typeof r === 'object' && r !== null && !Array.isArray(r))
    : [];
  const want = typeof dept === 'string' ? dept.trim().toLowerCase() : '';
  if (want === '') return list;
  return list.filter((r) => deptLabel(r.ksmc).toLowerCase() === want);
}
