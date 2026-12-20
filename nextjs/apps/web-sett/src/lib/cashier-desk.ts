import { formatBookingMoney } from './booking-esb';
import { filterQueueRowsByDept } from './dept-waiting';
import { compareQueueByQueno, deptLabel, filterQueueRows, type QueueRow } from './queue-board';

/** Nhóm bàn thu ngân theo khoa — giữ đúng type CashierDeskRow (groupQueueByDept trả QueueRow[]). */

/**
 * Bàn thu ngân ngoại trú (#41, dot-36) — helper thuần (dễ unit test).
 *
 * Một dòng bàn thu ngân = 1 dòng hàng đợi chờ khám (QueueRow: mzh, brxm,
 * ksmc, ysxm, ghsj, queno) + phí khám đã trả (ghf/zlf từ OutpatRegRecord
 * theo mzh) + cờ nợ (Y028 theo mzh qua BFF bill-unpaid đã có ở dot-34).
 * Không mock, không hardcode bệnh nhân — dữ liệu thật từ BFF
 * /api/sett/cashier-desk.
 */

/** Trạng thái cờ nợ của 1 ca: còn đơn chưa trả / không nợ / chưa tra được. */
export type UnpaidStatus = 'unpaid' | 'clear' | 'unknown';

export interface CashierDeskRow extends QueueRow {
  /** Phí khám (ghf) — null khi không có hồ sơ reg-record khớp. */
  ghf: number | null;
  /** Phí điều trị (zlf) — null khi không có hồ sơ reg-record khớp. */
  zlf: number | null;
  /** false = không lấy được phí (reg-record 40004 hoặc lỗi) — hiển thị
   * "Chưa có dữ liệu phí", KHÔNG hiển thị 0 ₫ gây hiểu lầm (tiền lệ dot-21). */
  feesKnown: boolean;
  unpaidStatus: UnpaidStatus;
  /** Số đơn thuốc chưa thanh toán (Y028) — 0 khi không nợ. */
  unpaidCount: number;
  /** Tổng tiền các đơn chưa thanh toán (zje) — 0 khi không nợ. */
  unpaidTotal: number;
}

export interface CashierDeskSummary {
  total: number;
  unpaidCases: number;
  clearCases: number;
  unknownCases: number;
}

/** Tổng hợp 3 số trên dải thống kê đầu trang. */
function validRows<T>(rows: T[]): T[] {
  return Array.isArray(rows)
    ? rows.filter((r) => typeof r === 'object' && r !== null && !Array.isArray(r))
    : [];
}

export function summarizeDesk(input: CashierDeskRow[]): CashierDeskSummary {
  const rows = validRows(input);
  return {
    total: rows.length,
    unpaidCases: rows.filter((r) => r.unpaidStatus === 'unpaid').length,
    clearCases: rows.filter((r) => r.unpaidStatus === 'clear').length,
    unknownCases: rows.filter((r) => r.unpaidStatus === 'unknown').length,
  };
}

/**
 * Nhãn phí khám của 1 ca: "Phí khám 0,00 ₫ · Phí điều trị 15,00 ₫".
 * feesKnown=false -> "Chưa có dữ liệu phí" (không bao giờ hiển thị 0 ₫
 * khi chưa lấy được phí — tiền lệ dot-21).
 */
export function feesLabel(row: CashierDeskRow): string {
  if (typeof row !== 'object' || row === null || row.feesKnown !== true) return 'Chưa có dữ liệu phí';
  return `Phí khám ${formatBookingMoney(row.ghf)} · Phí điều trị ${formatBookingMoney(row.zlf)}`;
}

/**
 * Nhãn cờ nợ của 1 ca: "Còn 2 đơn chưa trả · 25,50 ₫" / "Không nợ" /
 * "Chưa rõ — lỗi tra cứu" (Y028 lỗi thật, không phải rỗng).
 */
export function unpaidLabel(row: CashierDeskRow): string {
  if (typeof row === 'object' && row !== null && row.unpaidStatus === 'unpaid') {
    // dot-1602: unpaidCount Infinity/object/lẻ hiện "Còn Infinity đơn" giả.
    if (typeof row.unpaidCount !== 'number' || !Number.isInteger(row.unpaidCount) || row.unpaidCount <= 0) {
      return 'Chưa rõ — lỗi tra cứu';
    }
    const total =
      typeof row.unpaidTotal === 'number' && Number.isFinite(row.unpaidTotal) && row.unpaidTotal > 0
        ? ` · ${formatBookingMoney(row.unpaidTotal)}`
        : '';
    return `Còn ${row.unpaidCount} đơn chưa trả${total}`;
  }
  if (typeof row === 'object' && row !== null && row.unpaidStatus === 'clear') return 'Không nợ';
  return 'Chưa rõ — lỗi tra cứu';
}

/** Lọc theo từ khóa (tên/mzh/blh/py, như hàng đợi) rồi theo khoa. */
export function filterDeskRows(rows: CashierDeskRow[], keyword: string, dept: string): CashierDeskRow[] {
  return filterQueueRowsByDept(filterQueueRows(rows, keyword), dept);
}

/** Nhóm theo khoa (như QueueBoard): khoa xếp theo tên vi-VN, dòng trong khoa xếp theo queno tăng dần. */
export function groupDeskByDept(rows: CashierDeskRow[]): { dept: string; rows: CashierDeskRow[] }[] {
  const map = new Map<string, CashierDeskRow[]>();
  for (const r of validRows(rows)) {
    const dept = deptLabel(r.ksmc);
    const list = map.get(dept);
    if (list) list.push(r);
    else map.set(dept, [r]);
  }
  const groups = [...map.entries()].map(([dept, list]) => ({
    dept,
    // dot-1575: dùng chung comparator queue-board (queno NaN/null cả hai
    // phía trước đây hiệu NaN, sort không ổn định).
    rows: [...list].sort(compareQueueByQueno),
  }));
  groups.sort((a, b) => a.dept.localeCompare(b.dept, 'vi-VN'));
  return groups;
}

/** Danh sách khoa có trong dữ liệu, kèm số ca mỗi khoa (cho chip lọc). */
export function deskDeptOptions(rows: CashierDeskRow[]): { dept: string; count: number }[] {
  const map = new Map<string, number>();
  for (const r of validRows(rows)) {
    const d = deptLabel(r.ksmc);
    map.set(d, (map.get(d) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([dept, count]) => ({ dept, count }))
    .sort((a, b) => a.dept.localeCompare(b.dept, 'vi-VN'));
}
