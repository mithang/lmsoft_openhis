/**
 * dot-2197 partial-fix150 (verify190): kiểm payload trang người
 * dùng fail-closed ở cả hai tầng BFF (lib/users.ts) và client
 * (UsersClient), thay lọc lặng dòng rác + safeCount lùi/nâng total.
 *
 * Spec chứng minh trực tiếp:
 * - .NET HIS.BaseAPI SysUserController.GetPagintionUserListAsync
 *   trả BusResult<PageResponseRow<List<SysUserVO>>>; PageResponse
 *   .total là `int`, rows là List<SysUserVO> (dòng object).
 * - SysUserDmnService.GetPagintionUserList gọi
 *   GetJoinOrderbyPageList(offset, limit, ...) ->
 *   SqlSugar ToPageListAsync(PageIndexOffset(offset, limit), limit,
 *   totalNumber) với PageIndexOffset = offset>0&&limit>0 ?
 *   offset/limit+1 : 1 (chia nguyên). Nên số dòng xác định duy
 *   nhất: start = floor(offset/limit)*limit (offset<=0 -> 0),
 *   rows.length = min(limit, max(0, total-start)). Trang vượt cuối
 *   rows=[]/total>0 và rỗng thật rows=[]/total=0 đều hợp lệ.
 *   dot-2262 (verify254, đóng residual baseapi rows=null; cùng
 *   kết luận spec dot-2255 ở lib/users.ts): rows luôn là mảng
 *   kết quả ToPageListAsync (BaseDmnService.cs:276-286 gán
 *   rows=result), không bao giờ null — PageResponseRow.rows
 *   khai nullable (PageResponse.cs:15) và null-check trước
 *   ForEach (SysUserDmnService.cs:74) chỉ là phòng thủ kiểu,
 *   không có nhánh nào gán null. rows=null kèm cả total=0 là
 *   lệch spec, không phải rỗng thật (trước dot-2262 helper này
 *   còn cho null+total=0 qua thành [] giả ở đường baseapi
 *   getSysUserPage).
 * - BFF GET /api/nguoi-dung trả usersOk(rows, total): không lọc
 *   khoa total = total vendor, rows nguyên trang vendor; lọc khoa
 *   BFF lấy offset=0/limit=1000, lọc rồi slice(offset, offset+limit)
 *   và total = filtered.length. Client luôn gửi offset căn theo
 *   limit ((page-1)*pageSize, gom khoa bội số 100/limit 100) nên
 *   cả hai nhánh data.length = min(limit, max(0, total-offset)).
 *
 * Trước đây BFF lọc lặng dòng null/vô hướng/mảng lồng, safeCount
 * đọc total chuỗi/thập phân/âm thành số giả và nâng total nhỏ hơn
 * số dòng; client objectRows + safeCount lặp lại — payload lệch
 * spec thành tổng giả/dòng mất im lặng/rỗng giả. Nay lệch bất kỳ
 * invariant nào -> null để tầng gọi báo lỗi tường minh. Field
 * trong dòng giữ nguyên chuẩn hoá cũ (optStr/optBool/looseStr,
 * userCellText/ztLabel/lockText) — nullable thật không đổi.
 */
export interface UsersPage<T> {
  data: T[];
  total: number;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

function isWindow(offset: unknown, limit: unknown): boolean {
  return (
    typeof offset === 'number' &&
    Number.isSafeInteger(offset) &&
    offset >= 0 &&
    typeof limit === 'number' &&
    Number.isSafeInteger(limit) &&
    limit >= 1
  );
}

/**
 * Dòng upstream vendor đã kiểm invariant, hoặc null khi lệch spec.
 * offset/limit là cửa sổ đã gửi vendor (đã chuẩn hoá nguyên như
 * buildSysUserPageBody); start theo PageIndexOffset chia nguyên.
 */
export function sysUserUpstreamRows(
  page: unknown,
  offset: number,
  limit: number,
): Record<string, unknown>[] | null {
  if (!isWindow(offset, limit) || !isRecord(page)) return null;
  const { total, rows } = page;
  if (!isCount(total)) return null;
  // dot-2262: rows=null (kể cả total=0) là lệch spec — xem header.
  if (!Array.isArray(rows)) return null;
  const start = offset > 0 ? Math.floor(offset / limit) * limit : 0;
  if (rows.length !== Math.min(limit, Math.max(0, total - start))) {
    return null;
  }
  for (const row of rows) {
    if (!isRecord(row)) return null;
  }
  return rows as Record<string, unknown>[];
}

/**
 * Payload BFF { ok:true, data, total } phía client, hoặc null khi
 * lệch spec. offset phải căn theo limit như hai call-site thật
 * (phân trang bảng + gom dropdown khoa); lệch căn là lỗi caller,
 * không đoán cửa sổ.
 */
export function usersPageState<T>(
  json: unknown,
  offset: number,
  limit: number,
): UsersPage<T> | null {
  if (!isWindow(offset, limit) || offset % limit !== 0) return null;
  if (!isRecord(json) || json.ok !== true) return null;
  const { data, total } = json;
  if (!Array.isArray(data) || !isCount(total)) return null;
  if (data.length !== Math.min(limit, Math.max(0, total - offset))) {
    return null;
  }
  for (const row of data) {
    if (!isRecord(row)) return null;
  }
  return { data: data as T[], total };
}
