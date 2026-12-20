/**
 * Vai trò người dùng đang giữ — dot-2026. Nguồn gốc: Sett.API parity
 * User_Roles (ParityService.UserRoles158: Sys_UserRole zt='1' join
 * Sys_User theo Account, left join Sys_Role zt='1' -> RoleId/roleName/
 * roleCode). BFF POST /api/sett/parity {action:'User_Roles',
 * params:{account}} — action đã allowlist từ trước, chỉ đọc; gán/bỏ
 * vai trò (Role_submitRoleUser) không mở tại trang chi tiết này.
 * Dòng role đã bị tắt (roleName null) vẫn hiện mã RoleId để không giấu
 * gán quyền còn tồn tại trong Sys_UserRole.
 */
export interface HeldRole {
  id: string;
  name: string;
  code: string | null;
}

export function parseHeldRoles(data: unknown): HeldRole[] {
  const rows: unknown[] = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { rows?: unknown }).rows)
      ? ((data as { rows: unknown[] }).rows)
      : [];
  const seen = new Set<string>();
  const out: HeldRole[] = [];
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    const row = r as Record<string, unknown>;
    const pick = (...keys: string[]) => {
      for (const k of keys) if (typeof row[k] === 'string' && (row[k] as string).trim()) return (row[k] as string).trim();
      return '';
    };
    // Id là khóa Sys_UserRole, KHÔNG phải RoleId — không fallback.
    const id = pick('RoleId', 'roleId');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const name = pick('roleName', 'RoleName', 'name', 'Name') || `Vai trò ${id} (đã tắt hoặc thiếu tên)`;
    out.push({ id, name, code: pick('roleCode', 'RoleCode', 'code', 'Code') || null });
  }
  return out;
}
