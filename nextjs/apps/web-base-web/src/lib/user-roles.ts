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

/** dot-2092: checkstate backend là int (Count hoặc 1/0) — chỉ số
 * nguyên dương/chuỗi nguyên thập phân mới là đang giữ; Number() trần
 * nhận true/[1]/"0x1"/"1e0"/"+1"/"1.0"/0.5/Infinity thành vai trò giả. */
function isHeldCheckstate(v: unknown): boolean {
  if (typeof v === 'number') return Number.isSafeInteger(v) && v > 0;
  if (typeof v === 'string') {
    const t = v.trim();
    return /^\d+$/.test(t) && /[1-9]/.test(t);
  }
  return false;
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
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
 * null để client hiện lỗi tường minh, không rỗng/thiếu giả. Vai trò
 * không giữ vẫn bỏ qua như cũ; checkstate chuỗi nguyên dot-2092 giữ
 * nguyên, không chặt thêm. [] thật (count 0) giữ nguyên.
 */
export function parseHeldRoles(data: unknown, count: unknown): HeldRole[] | null {
  const rows: unknown[] | null = Array.isArray(data)
    ? data
    : isPlainRecord(data) && Array.isArray(data.rows)
      ? data.rows
      : null;
  if (!rows) return null;
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count !== rows.length) {
    return null;
  }
  const seen = new Set<string>();
  const out: HeldRole[] = [];
  for (const r of rows) {
    if (!isPlainRecord(r)) return null;
    if (!isHeldCheckstate(r.checkstate)) continue;
    const id = typeof r.id === 'string' ? r.id.trim() : '';
    const name = typeof r.text === 'string' ? r.text.trim() : '';
    if (!id || !name || seen.has(id)) return null;
    if (r.value != null && typeof r.value !== 'string') return null;
    seen.add(id);
    const code = typeof r.value === 'string' ? r.value.trim() : '';
    out.push({ id, name, code: code || null });
  }
  return out;
}
