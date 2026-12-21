/**
 * dot-2210 partial-fix163 (verify203): kiểm payload trang người
 * dùng fail-closed ở cả hai tầng BFF (lib/users.ts) và client
 * (UsersClient), thay lọc lặng dòng rác + safeCount lùi total.
 * Mẫu CIS dot-2197, spec đối chiếu trực tiếp lại cho PDS.
 * dot-2260: tầng BFF chuyển hẳn vào SysUserPageDataSchema
 * (lib/users.ts, thêm danh tính id/account/topOrganizeId +
 * rows null fail kể cả total=0) nên sysUserUpstreamRows bị gỡ;
 * file này còn usersPageState phía client:
 *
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
 *   (dot-2210 còn cho rows=null khi total=0; dot-2260 siết:
 *   ToPageListAsync luôn trả List nên null là upstream hỏng.)
 * - BFF GET /api/nguoi-dung trả usersOk(rows, total): không lọc
 *   khoa total = total vendor, rows nguyên trang vendor; lọc khoa
 *   BFF lấy offset=0/limit=1000, lọc rồi slice(offset, offset+limit)
 *   và total = filtered.length. Client luôn gửi offset căn theo
 *   limit ((page-1)*pageSize, gom khoa bội số 100/limit 100) nên
 *   cả hai nhánh data.length = min(limit, max(0, total-offset)).
 *
 * Trước đây BFF `page.rows ?? []` nuốt rows null/thiếu bất kể
 * total và không kiểm cửa sổ (trang ngắn/dài, total nhỏ hơn số
 * dòng qua nguyên); client objectRows lọc lặng dòng rác và
 * safeCount lùi total hỏng thành list.length/offset+length —
 * payload lệch spec thành tổng giả/dòng mất im lặng/rỗng giả.
 * Nay lệch bất kỳ invariant nào -> null để tầng gọi báo lỗi
 * tường minh. Field trong dòng giữ nguyên chuẩn hoá cũ
 * (optStr/optBool/looseStr, text/lockText) — nullable thật
 * không đổi.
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
