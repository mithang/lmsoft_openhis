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
    // dot-2054: checkstate bool true/mảng [1]/object không thành
    // đã gán giả (Number(...)>0); chỉ số hữu hạn/chuỗi số >0.
    const cs = row.checkstate;
    const checked =
      typeof cs === 'number'
        ? Number.isFinite(cs) && cs > 0
        : typeof cs === 'string' && cs.trim() !== '' && Number.isFinite(Number(cs.trim())) && Number(cs.trim()) > 0;
    if (!checked) continue;
    const id = typeof row.id === 'string' ? row.id.trim() : '';
    const name = typeof row.text === 'string' ? row.text.trim() : '';
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    const code = typeof row.value === 'string' ? row.value.trim() : '';
    out.push({ id, name, code: code || null });
  }
  return out;
}
