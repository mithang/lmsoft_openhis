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
    if (!isHeldCheckstate(row.checkstate)) continue;
    const id = typeof row.id === 'string' ? row.id.trim() : '';
    const name = typeof row.text === 'string' ? row.text.trim() : '';
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    const code = typeof row.value === 'string' ? row.value.trim() : '';
    out.push({ id, name, code: code || null });
  }
  return out;
}
