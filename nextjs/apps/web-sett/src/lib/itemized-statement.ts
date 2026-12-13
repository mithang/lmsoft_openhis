import { formatCountVi, formatDecimalVi } from './money';

/**
 * Sao kê chi tiết viện phí — logic thuần (tính năng #9, nghiên cứu
 * 2026-12-12 §3 #9; dot-13). Dữ liệu THẬT qua 2 BFF đã wire
 * (/api/sett/orders + /api/sett/order-detail, Sett.API 7002 OrderQuery /
 * OrderDetailQuery, không cần JWT).
 *
 * GIỚI HẠN THẬT: Sett.API trả passthrough (`select *` — schema chỉ biết
 * khi có dòng đơn thật). Demo 0 dòng đơn (probe 2026-12-12: VisitNo lẫn
 * CardNo đều 40004) nên KHÔNG hardcode tên cột tiền / tên field trạng
 * thái đã trả: bảng render key/value ĐỘNG từ đúng key Sett.API trả về,
 * tổng tiền + trạng thái đã/chưa trả chỉ hiện khi có dữ liệu thật (chúng
 * nằm trong chính các cột động đó). Số hiển thị theo vi-VN, KHÔNG gán đơn
 * vị tiền cho field chưa biết là tiền.
 */

export type StatementRow = Record<string, unknown>;

/** Số đơn hàng của 1 dòng (tìm key `OrderNo` không phân biệt hoa/thường). */
export function orderNoOf(row: StatementRow): string | null {
  const key = Object.keys(row).find((k) => k.toLowerCase() === 'orderno');
  const v = key ? row[key] : undefined;
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

/** Cột bảng = hợp các key Sett.API trả về (thứ tự xuất hiện), không đoán trước. */
export function columnsOf(rows: StatementRow[]): string[] {
  const keys: string[] = [];
  for (const r of rows) {
    for (const k of Object.keys(r)) {
      if (!keys.includes(k)) keys.push(k);
    }
  }
  return keys;
}

/** Giá trị 1 ô: số nguyên -> đếm vi-VN, số thập phân -> 2 chữ số, bool -> Có/Không. */
export function formatStatementValue(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') {
    return Number.isInteger(v) ? formatCountVi(v) : formatDecimalVi(v, 2);
  }
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return String(v);
}

/** Key React ổn định cho 1 dòng đơn: OrderNo thật, nếu không có thì theo vị trí. */
export function statementRowKey(row: StatementRow, index: number): string {
  return orderNoOf(row) ?? `dong-${index}`;
}
