/**
 * Vai trò người dùng đang giữ — dot-2025. Nguồn gốc: RoleController.GetRoleList
 * (userId, organizeId) trả cây vai trò zt=1 của tổ chức, checkstate =
 * Count(Sys_UserRole của user) nên >0 là đang giữ, 0 là chưa gán. BFF
 * /api/base?action=Role_GetRoleList&userId=<Id> (OrganizeId từ session).
 * Chỉ đọc; gán/bỏ vai trò là ghi (User_UpdateUserRole / Role_SubmitRoleUser)
 * đã có đường riêng ở trang quản trị, không mở tại trang chi tiết này.
 */
export interface HeldRole {
  id: string;
  name: string;
  code: string | null;
}

/**
 * dot-2092: checkstate backend là int (Count hoặc 1/0) — chỉ số
 * nguyên/chuỗi nguyên thập phân mới hợp lệ; Number() trần nhận
 * true/[1]/"0x1"/"1e0"/"+1"/"1.0"/0.5/Infinity thành vai trò giả.
 * Vòng 46 S4: trả số đếm đã kiểm (null = lệch spec) thay vì
 * boolean đang giữ, để checkstate rác/thiếu/vượt trần int32 của
 * Count gốc thành lỗi tường minh thay vì bị nuốt thành "không
 * giữ" (danh sách thiếu/"chưa gán vai trò" giả). Chuỗi nguyên
 * legacy kể cả '01'/'00' và biên int32/0 thật giữ nguyên.
 */
function checkstateOf(v: unknown): number | null {
  if (typeof v === 'number') {
    return Number.isSafeInteger(v) && v >= 0 && v <= 2147483647 ? v : null;
  }
  if (typeof v === 'string') {
    const t = v.trim();
    if (!/^\d+$/.test(t)) return null;
    const n = Number(t);
    return n <= 2147483647 ? n : null;
  }
  return null;
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Chỉ đọc field tự có của payload; field thừa kế prototype không
 * phải dữ liệu máy chủ trả (đồng bộ vòng 45 S4). */
function ownField(r: Record<string, unknown>, key: string): unknown {
  return Object.prototype.hasOwnProperty.call(r, key) ? r[key] : undefined;
}

/**
 * dot-2159 (partial-fix113, mẫu dot-2158 web-or): trước đây payload lạ
 * bị nuốt thành []/thiếu — client set trần parseHeldRoles(body.data)
 * nên hiện "chưa được gán vai trò nào" giả. Spec gốc trực tiếp:
 * HOSP.API BaseController.Role_GetRoleList trả List<Node> (Node:
 * id=role.Id khóa chính SysRoleEntity, text=role.Name, value=role.Code
 * nullable, checkstate=int Count Sys_UserRole), rỗng thật khi tổ chức
 * chưa có vai trò zt=1; RoleController.GetRoleList gốc cùng shape
 * TreeViewModel. BFF /api/base ok:true luôn kèm count=baseResultCount
 * (data mảng → count=data.length; dạng bọc {rows} cũ dot-2025 →
 * count=rows.length). Vì vậy data không phải mảng/{rows}, count lệch/
 * thiếu, phần tử không phải object, vai trò đang giữ thiếu id/text,
 * value không phải chuỗi/null/thiếu hoặc trùng id đều là lệch spec → trả
 * null để client hiện lỗi tường minh, không rỗng/thiếu giả. [] thật
 * (count 0) giữ nguyên.
 *
 * Vòng 46 S4 khóa nốt phía client theo đúng spec máy chủ
 * RoleListTreeNodesSchema (base-api.ts vòng 42 S1) — BFF đã typed
 * fail-closed nên payload lệch tới đây là hỏng hợp đồng, không lọc
 * lặng: mọi dòng kể cả không giữ phải có id khóa chính không
 * trắng/khác '*'/khác chữ Infinity/NaN và không trùng (kể cả khác
 * khoảng trắng bao), text/value chuỗi hoặc null/thiếu, checkstate
 * hợp lệ (xem checkstateOf), field Node cố định có mặt phải đúng
 * parentId=null, isexpand/complete/showcheck=true,
 * hasChildren=false, img/Ex1/Code/Ex3=null (vắng mặt = shape cũ,
 * giữ nguyên như parseAuthOrgNodes); metadata wrapper {rows} có
 * mặt phải khớp total/records=số dòng, page=1 (mẫu vòng 18 S1).
 * Vai trò không giữ hợp lệ vẫn bỏ qua như cũ; text/value null
 * thật ở dòng không giữ và code rỗng -> null giữ nguyên.
 */
export function parseHeldRoles(data: unknown, count: unknown): HeldRole[] | null {
  const rows: unknown[] | null = Array.isArray(data)
    ? data
    : isPlainRecord(data) && Array.isArray(ownField(data, 'rows'))
      ? (ownField(data, 'rows') as unknown[])
      : null;
  if (!rows) return null;
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count !== rows.length) {
    return null;
  }
  if (isPlainRecord(data)) {
    const total = ownField(data, 'total');
    const records = ownField(data, 'records');
    const page = ownField(data, 'page');
    if (total !== undefined && total !== rows.length) return null;
    if (records !== undefined && records !== rows.length) return null;
    if (page !== undefined && page !== 1) return null;
  }
  const seen = new Set<string>();
  const out: HeldRole[] = [];
  for (const r of rows) {
    if (!isPlainRecord(r)) return null;
    const rawId = ownField(r, 'id');
    const id = typeof rawId === 'string' ? rawId.trim() : '';
    const rawText = ownField(r, 'text');
    const rawValue = ownField(r, 'value');
    const checkstate = checkstateOf(ownField(r, 'checkstate'));
    const nullableNodeField = (key: string): boolean => {
      const v = ownField(r, key);
      return v === undefined || v === null;
    };
    if (
      !id ||
      id === '*' ||
      /^[+-]?(Infinity|NaN)$/.test(id) ||
      seen.has(id) ||
      (rawText !== undefined && rawText !== null && typeof rawText !== 'string') ||
      (rawValue !== undefined && rawValue !== null && typeof rawValue !== 'string') ||
      checkstate === null ||
      !nullableNodeField('parentId') ||
      !nullableNodeField('img') ||
      !nullableNodeField('Ex1') ||
      !nullableNodeField('Code') ||
      !nullableNodeField('Ex3') ||
      (ownField(r, 'isexpand') !== undefined && ownField(r, 'isexpand') !== true) ||
      (ownField(r, 'complete') !== undefined && ownField(r, 'complete') !== true) ||
      (ownField(r, 'showcheck') !== undefined && ownField(r, 'showcheck') !== true) ||
      (ownField(r, 'hasChildren') !== undefined && ownField(r, 'hasChildren') !== false)
    ) {
      return null;
    }
    seen.add(id);
    if (checkstate === 0) continue;
    const name = typeof rawText === 'string' ? rawText.trim() : '';
    if (!name) return null;
    const code = typeof rawValue === 'string' ? rawValue.trim() : '';
    out.push({ id, name, code: code || null });
  }
  return out;
}
