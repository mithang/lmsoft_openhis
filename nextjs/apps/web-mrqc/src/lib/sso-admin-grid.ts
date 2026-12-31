/**
 * dot-2132 (partial-fix86): chốt lưới sso-admin phía client — BFF
 * /api/sso-admin trả {ok:true,data:{rows,total,page,records}} đã
 * normalizeGrid server-side (rows object thật, total/page/records
 * int — Pagination.cs), nhưng component trước đây chỉ kiểm
 * !json.data rồi setGrid trần: rows không phải mảng vỡ render,
 * dòng null/số/chuỗi thành dòng trắng giả/crash getRowKey, total/
 * records âm-lẻ-chuỗi-Infinity hiện thô "Tổng số: -5 dòng · trang
 * 2.5/-2", records nhỏ hơn dòng thật thành tổng giả (mẫu
 * drugDictPageState dot-2129 + pagedGridState herp dot-2108).
 * Sai shape -> null để component hiện lỗi, không rỗng giả; giá
 * trị thật giữ nguyên (total/records 0 khi rỗng, page thật).
 * File thuần (không import server) để client component dùng được.
 *
 * dot-2165 (partial-fix119, residual verify158): BFF normalizeGrid
 * đã fail-closed (web-mrms dot-2163; web-mrqc/web-emr/web-sso
 * dot-2164) nên payload ok:true đúng spec luôn là object
 * {rows: mảng dòng object id string (normalizeSysLog/Role),
 * total/page/records safe-int, records >= rows.length,
 * records = 0 <=> total = 0}, []+total:0+records:0 là rỗng thật
 * và trang vượt cuối (rows rỗng, records > 0, page > total) hợp
 * lệ. Validator client trước đây vẫn lọc dòng rác/id rác thành
 * thiếu/rỗng giả và fallback total/page/records hỏng (Math.max,
 * trang yêu cầu, rows.length) thành tổng/trang giả khi BFF lạ.
 * Nay lệch spec -> null để component hiện lỗi tường minh, không
 * lọc/fallback lặng; tham số trang yêu cầu giữ cho tương thích
 * call-site nhưng không còn dùng làm fallback.
 *
 * mrqc r7 s4: row trả nguyên passthrough nên field bí mật
 * non-null mọi cấp (cấp trên/dòng/lồng/chuỗi JSON, key Unicode)
 * trong payload BFF/proxy lệch spec cũng fail-closed -> null như
 * shape hỏng (server normalizeGrid đã ném lỗi từ vòng 6); bí mật
 * null và lưới rỗng thật []/total 0 giữ nguyên.
 */
import { hasNonNullSecretField } from './strip-payload';

export interface SsoAdminGridState<T> {
  rows: T[];
  total: number;
  page: number;
  records: number;
}

export function ssoAdminGridState<T>(
  data: unknown,
  _requestedPage: unknown = 1,
): SsoAdminGridState<T> | null {
  // dot-2167: giữ chữ ký call-site (dot-2165) nhưng không fallback
  // theo trang yêu cầu; void để qua ESLint no-unused-vars khi build.
  void _requestedPage;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  if (hasNonNullSecretField(data)) return null;
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.rows)) return null;
  const rows: T[] = [];
  for (const row of d.rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
    // id spec BFF là string (normalizeSysLog/Role); id số/object/
    // mảng/thiếu là BFF lệch shape, không ép ''/String(id) lặng.
    if (typeof (row as Record<string, unknown>).id !== 'string') return null;
    rows.push(row as T);
  }
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  const total = safeInt(d.total, 0);
  const page = safeInt(d.page, 1);
  const records = safeInt(d.records, 0);
  if (total === null || page === null || records === null) return null;
  if (records < rows.length) return null;
  if ((records === 0) !== (total === 0)) return null;
  return { rows, total, page, records };
}
