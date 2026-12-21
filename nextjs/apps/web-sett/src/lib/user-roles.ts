/**
 * Vai trò người dùng đang giữ — dot-2026, fail-closed dot-2161.
 * Nguồn gốc KHÁC 9 portal dùng SsoAdminController.GetRoleList
 * (List<RoleTreeNode> + checkstate + BFF count): Sett đi qua parity
 * User_Roles (ParityService.UserRoles158) trả
 * ResponseBaseOld.Ok(list), list = Q(...) List<Dictionary<string,
 * object>> với đúng cột SQL `ur.Id, ur.UserId, ur.RoleId,
 * r.Name roleName, r.Code roleCode` (Sys_UserRole zt='1' inner join
 * Sys_User theo Account, LEFT join Sys_Role zt='1'); SettDb.Read đổi
 * DBNull thành null. Envelope BFF POST /api/sett/parity dùng chung
 * 415 action là {ok, data, msg} — KHÔNG có count, data là mảng dòng
 * thô (trang /vai-tro còn đọc cột roleName/roleCode/RoleId từ chính
 * payload này nên BFF không biến đổi data, chỉ validate).
 * Hệ quả shape thật: [] là rỗng thật (chưa gán vai trò / không có
 * user); roleName/roleCode null là thật khi vai trò đã tắt/thiếu
 * (left join; SysRoleEntity.Name/Code không [Required]) nên vẫn hiện
 * RoleId thay vì giấu gán quyền; không có checkstate để lọc.
 * Chỉ đọc; gán/bỏ vai trò (Role_submitRoleUser) không mở tại đây.
 */
export interface HeldRole {
  id: string;
  name: string;
  code: string | null;
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/**
 * dot-2161 (partial-fix115): trước đây payload lạ bị nuốt thành []
 * hoặc thiếu lặng lẽ — UI hiện "chưa được gán vai trò nào" giả.
 * Lệch spec UserRoles158 → null để BFF trả 502 / client hiện lỗi
 * tường minh: data không phải mảng (kể cả dạng bọc {rows} — action
 * này không qua Grid() nên không bao giờ có rows), phần tử không
 * phải object, thiếu khóa RoleId/roleName/roleCode (SettDb.Read luôn
 * trả đủ cột, DBNull thành null), RoleId không phải chuỗi không
 * rỗng (khóa vai trò SysUserRoleEntity.RoleId; Id là khóa
 * Sys_UserRole, KHÔNG fallback sang Id), roleName/roleCode không
 * phải chuỗi|null.
 * Giữ nguyên hành vi đúng spec cũ: [] thật là []; roleName
 * null/rỗng → nhãn dự phòng kèm RoleId; roleCode null/rỗng → null;
 * trùng RoleId gộp một (SQL không DISTINCT và không có bằng chứng
 * unique Sys_UserRole(UserId,RoleId) — dòng gán trùng vẫn là một
 * vai trò đang giữ, gộp không mất thông tin vì cùng left join).
 */
export function parseHeldRoles(data: unknown): HeldRole[] | null {
  if (!Array.isArray(data)) return null;
  const seen = new Set<string>();
  const out: HeldRole[] = [];
  for (const r of data) {
    if (!isPlainRecord(r)) return null;
    if (!('RoleId' in r) || !('roleName' in r) || !('roleCode' in r)) return null;
    const id = typeof r.RoleId === 'string' ? r.RoleId.trim() : '';
    if (!id) return null;
    if (r.roleName !== null && typeof r.roleName !== 'string') return null;
    if (r.roleCode !== null && typeof r.roleCode !== 'string') return null;
    if (seen.has(id)) continue;
    seen.add(id);
    const name =
      typeof r.roleName === 'string' && r.roleName.trim()
        ? r.roleName.trim()
        : `Vai trò ${id} (đã tắt hoặc thiếu tên)`;
    const code =
      typeof r.roleCode === 'string' && r.roleCode.trim() ? r.roleCode.trim() : null;
    out.push({ id, name, code });
  }
  return out;
}
