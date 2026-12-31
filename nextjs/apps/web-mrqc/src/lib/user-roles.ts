/**
 * Vai trò người dùng đang giữ — dot-2026. Nguồn gốc: BaseAPI
 * SsoAdminController.GetRoleList (SysRole/GetRoleList(orgId, userId) gốc)
 * trả cây vai trò của tổ chức, checkstate/selected đánh dấu vai trò user
 * đang giữ. BFF POST /api/sso-admin {action:'GetRoleList', targetUserId}
 * (OrganizeId + danh tính từ session, targetUserId là người dùng đích).
 * Chỉ đọc; gán/bỏ vai trò là ghi ở cổng SSO/quản trị, không mở tại đây.
 */
import { hasNonNullSecretField } from './strip-payload';

export interface HeldRole {
  id: string;
  name: string;
  code: string | null;
}

/** dot-2093 (mẫu dot-2092, đóng 9/9): checkstate backend là int
 * (Count hoặc 1/0) — chỉ số nguyên dương/chuỗi nguyên thập phân
 * thuần mới là đang giữ; Number() trần nhận true/[1]/"0x1"/"1e0"/
 * "+1"/"1.0"/0.5/Infinity thành vai trò đang giữ giả. */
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
 * dot-2160 (partial-fix114, mẫu dot-2158 web-or + value-lạ của
 * dot-2159 base): trước đây payload lạ bị nuốt thành []/thiếu — BFF
 * trả ok:true + "chưa được gán vai trò nào" giả. Spec gốc
 * SsoAdminController.GetRoleList: BusResult<List<RoleTreeNode>>, rỗng
 * thật khi tổ chức chưa có vai trò (Ok(new List<RoleTreeNode>()));
 * mỗi phần tử là object {id=x.Id (khóa chính SysRoleEntity, không
 * null), text=x.Name ([Required], không null), code=x.Code
 * (nullable), selected bool, checkstate int 0/1}; value là khóa dự
 * phòng cũ cùng kiểu chuỗi/null. Vì vậy: data không phải mảng (giữ
 * dạng bọc {rows:[...]} cũ), phần tử không phải object, vai trò đang
 * giữ thiếu id/text, code/value không phải chuỗi/null/thiếu hoặc
 * trùng id đều là lệch spec → trả null để route báo lỗi tường minh
 * (502), không rỗng/thiếu giả. Vai trò không giữ vẫn bỏ qua như cũ
 * (không hiển thị); checkstate chuỗi nguyên dot-2092/2093 giữ
 * nguyên, không chặt thêm.
 */
export function parseHeldRoles(data: unknown): HeldRole[] | null {
  // mrqc r8 s4: field bí mật non-null cấp trên/dòng (kể cả dòng
  // không giữ)/lồng/chuỗi JSON là payload lệch spec — trước đây
  // bị drop thầm thành danh sách vai trò thành công giả; đồng bộ
  // code-match/sso-admin-grid vòng 7. Bí mật null/[] thật giữ.
  if (hasNonNullSecretField(data)) return null;
  const rows: unknown[] | null = Array.isArray(data)
    ? data
    : isPlainRecord(data) && Array.isArray(data.rows)
      ? data.rows
      : null;
  if (!rows) return null;
  const seen = new Set<string>();
  const out: HeldRole[] = [];
  for (const r of rows) {
    if (!isPlainRecord(r)) return null;
    if (!isHeldCheckstate(r.checkstate) && r.selected !== true) continue;
    const id = typeof r.id === 'string' ? r.id.trim() : '';
    const name = typeof r.text === 'string' ? r.text.trim() : '';
    if (!id || !name || seen.has(id)) return null;
    if ((r.code != null && typeof r.code !== 'string') ||
        (r.value != null && typeof r.value !== 'string')) return null;
    seen.add(id);
    const rawCode = typeof r.code === 'string' ? r.code : typeof r.value === 'string' ? r.value : '';
    out.push({ id, name, code: rawCode.trim() || null });
  }
  return out;
}

/**
 * dot-2160: phía client, BFF /api/sso-admin ok:true luôn trả
 * data=HeldRole[] (id/name chuỗi không rỗng đã trim, code chuỗi không
 * rỗng hoặc null, không trùng id — parseHeldRoles phía server) kèm
 * count=data.length. Trước đây client set trần
 * `Array.isArray(body.data) ? body.data.filter(...) : []`: data lạ
 * hoặc dòng rác bị lọc thành []/thiếu giả ("chưa được gán vai trò
 * nào"). Lệch shape → null để caller hiện lỗi tường minh; [] thật
 * (count 0) giữ nguyên.
 */
export function heldRolesOf(data: unknown, count: unknown): HeldRole[] | null {
  // mrqc r8 s4: như parseHeldRoles — bí mật non-null trong dòng
  // BFF/proxy lệch spec -> null, không drop thầm thành vai trò giả.
  if (hasNonNullSecretField(data)) return null;
  if (!Array.isArray(data)) return null;
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count !== data.length) {
    return null;
  }
  const seen = new Set<string>();
  const out: HeldRole[] = [];
  for (const r of data) {
    if (!isPlainRecord(r)) return null;
    const id = typeof r.id === 'string' ? r.id.trim() : '';
    const name = typeof r.name === 'string' ? r.name.trim() : '';
    const code =
      r.code === null ? null : typeof r.code === 'string' && r.code.trim() ? r.code.trim() : undefined;
    if (!id || !name || code === undefined || seen.has(id)) return null;
    seen.add(id);
    out.push({ id, name, code });
  }
  return out;
}
