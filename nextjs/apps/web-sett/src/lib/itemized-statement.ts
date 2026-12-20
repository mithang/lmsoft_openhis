import { formatCountVi, formatDecimalVi } from './money';
import { dynamicColumnKeys } from './dynamic-columns';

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
  // dot-1810: nhu orderNoOf patient-lookup (dot-1602) — entry null/mang
  // runtime khong crash Object.keys; statementRowKey roi ve dong-<index>.
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return null;
  const key = Object.keys(row).find((k) => k.toLowerCase() === 'orderno');
  const v = key ? row[key] : undefined;
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

/** Cột bảng = hợp key Sett.API trả về, đã lọc denylist dot-1338. */
export function columnsOf(rows: StatementRow[]): string[] {
  return dynamicColumnKeys(rows);
}

/**
 * Giá trị 1 ô: số nguyên -> đếm vi-VN, số thập phân -> 2 chữ số, bool ->
 * Có/Không, chuỗi giữ nguyên (key động lạ không đoán là count/tiền).
 * dot-1531: object/array lồng nhau ở cột động key lạ -> '—' fail-closed
 * (trước hiện "[object Object]"/"1,2" thô), số không hữu hạn -> '—'
 * (trước Infinity hiện "∞"); 0 thật giữ 0. dot-1545: chuỗi rỗng/toàn
 * khoảng trắng -> '—' (trước ô trống, lệch formatCellValue parity).
 * dot-1920: chuỗi có nội dung trim hai đầu như formatTextValue
 * dot-1909 — mọi caller đều là ô hiển thị tên/mã/khoa/đơn vị trên
 * dòng thô bffObjectRows (BillUnpaid/DoctorSchedule/Itemized/
 * PatientLookup/Lis), không caller nào cần đệm quanh có chủ đích,
 * khoảng trắng giữa giữ; vẫn không đoán key lạ là count/tiền.
 * Chỉ hiển thị — CSV generic
 * (csv-export.ts) vẫn giữ số thô/rỗng cho Excel, không qua helper này.
 */
export function formatStatementValue(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return '—';
    return Number.isInteger(v) ? formatCountVi(v) : formatDecimalVi(v, 2);
  }
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  if (typeof v === 'object') return '—';
  const s = String(v);
  return s.trim() === '' ? '—' : s.trim(); // dot-1920: nhu formatTextValue dot-1909
}

/** Key React ổn định cho 1 dòng đơn: OrderNo thật, nếu không có thì theo vị trí. */
export function statementRowKey(row: StatementRow, index: number): string {
  return orderNoOf(row) ?? `dong-${index}`;
}
