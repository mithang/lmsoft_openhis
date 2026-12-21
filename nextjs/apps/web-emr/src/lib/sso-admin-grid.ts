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
 */
export interface SsoAdminGridState<T> {
  rows: T[];
  total: number;
  page: number;
  records: number;
}

export function ssoAdminGridState<T>(
  data: unknown,
  requestedPage: unknown = 1,
): SsoAdminGridState<T> | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.rows)) return null;
  const rows = d.rows
    .filter(
      (r): r is Record<string, unknown> =>
        !!r && typeof r === 'object' && !Array.isArray(r),
    )
    .map((r) => {
      // id spec BFF là string (normalizeSysLog/Role asId); id rác
      // object/mảng từng thành key '[object Object]' trùng nhau.
      if (typeof r.id === 'string') return r as T;
      const id =
        typeof r.id === 'number' && Number.isFinite(r.id) ? String(r.id) : '';
      return { ...r, id } as T;
    });
  const safeInt = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  return {
    rows,
    total: Math.max(safeInt(d.total, 0) ?? 1, rows.length > 0 ? 1 : 0),
    page: safeInt(d.page, 1) ?? safeInt(requestedPage, 1) ?? 1,
    records: Math.max(safeInt(d.records, 0) ?? rows.length, rows.length),
  };
}
