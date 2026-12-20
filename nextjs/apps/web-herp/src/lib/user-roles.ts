/**
 * Vai trò người dùng đang giữ — dot-2027 (copy mẫu dot-2026 EMR/MRMS/MRQC).
 * Nguồn gốc: BaseAPI SsoAdminController.GetRoleList
 * (SysRole/GetRoleList(orgId, userId) gốc) trả cây vai trò của tổ chức,
 * checkstate/selected đánh dấu vai trò user đang giữ. BFF
 * POST /api/sso-admin {action:'GetRoleList', targetUserId}
 * (OrganizeId + danh tính từ session, targetUserId là người dùng đích).
 * Chỉ đọc; gán/bỏ vai trò là ghi ở cổng SSO/quản trị, không mở tại đây.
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
    if (!(Number(row.checkstate ?? 0) > 0) && row.selected !== true) continue;
    const id = typeof row.id === 'string' ? row.id.trim() : '';
    const name = typeof row.text === 'string' ? row.text.trim() : '';
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    const rawCode = typeof row.code === 'string' ? row.code : typeof row.value === 'string' ? row.value : '';
    out.push({ id, name, code: rawCode.trim() || null });
  }
  return out;
}
