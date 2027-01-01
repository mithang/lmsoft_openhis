/**
 * Vai trò người dùng đang giữ — dot-2026. Nguồn gốc: BaseAPI
 * SsoAdminController.GetRoleList (SysRole/GetRoleList(orgId, userId) gốc)
 * trả cây vai trò của tổ chức, checkstate/selected đánh dấu vai trò user
 * đang giữ. BFF POST /api/sso-admin {action:'GetRoleList', targetUserId}
 * (OrganizeId + danh tính từ session, targetUserId là người dùng đích).
 * Vòng 18 S2: gán/đổi vai trò mở tại chi tiết người dùng qua BFF
 * /api/nguoi-dung/[account]/vai-tro (UpdateUserRole gốc).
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

/** Vòng 18 S2 (mục 35 + phần ghi mục 31): một vai trò của tổ chức
 * kèm cờ người dùng đích đang giữ — nguồn cho UI gán/đổi vai trò. */
export interface RoleOption extends HeldRole {
  held: boolean;
}

/**
 * Vòng 18 S2: parse TOÀN BỘ cây vai trò GetRoleList (không chỉ vai
 * trò đang giữ như parseHeldRoles) cho màn gán vai trò. Fail-closed
 * chặt hơn parseHeldRoles: MỌI dòng phải đúng spec RoleTreeNode
 * {id, text không rỗng, code/value chuỗi|null, checkstate/selected}
 * và không trùng id — dòng rác bị bỏ qua thầm sẽ làm danh sách chọn
 * thiếu vai trò, người dùng lưu tập thiếu và vô tình gỡ vai trò thật
 * (UpdateUserRole thay toàn bộ tập). Lệch spec -> null (502).
 */
export function parseRoleOptions(data: unknown): RoleOption[] | null {
  if (hasNonNullSecretField(data)) return null;
  const rows: unknown[] | null = Array.isArray(data)
    ? data
    : isPlainRecord(data) && Array.isArray(data.rows)
      ? data.rows
      : null;
  if (!rows) return null;
  const seen = new Set<string>();
  const out: RoleOption[] = [];
  for (const r of rows) {
    if (!isPlainRecord(r)) return null;
    const id = typeof r.id === 'string' ? r.id.trim() : '';
    const name = typeof r.text === 'string' ? r.text.trim() : '';
    if (!id || !name || seen.has(id)) return null;
    if ((r.code != null && typeof r.code !== 'string') ||
        (r.value != null && typeof r.value !== 'string')) return null;
    seen.add(id);
    const rawCode = typeof r.code === 'string' ? r.code : typeof r.value === 'string' ? r.value : '';
    out.push({
      id, name, code: rawCode.trim() || null,
      held: isHeldCheckstate(r.checkstate) || r.selected === true,
    });
  }
  return out;
}

/** Vòng 18 S2: phía client, BFF vai-tro ok:true trả data=RoleOption[]
 * + count=data.length; lệch shape -> null, không set trần thành
 * danh sách rỗng/thiếu giả. */
export function roleOptionsOf(data: unknown, count: unknown): RoleOption[] | null {
  if (hasNonNullSecretField(data)) return null;
  if (!Array.isArray(data)) return null;
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count !== data.length) {
    return null;
  }
  const seen = new Set<string>();
  const out: RoleOption[] = [];
  for (const r of data) {
    if (!isPlainRecord(r)) return null;
    const id = typeof r.id === 'string' ? r.id.trim() : '';
    const name = typeof r.name === 'string' ? r.name.trim() : '';
    const code =
      r.code === null ? null : typeof r.code === 'string' && r.code.trim() ? r.code.trim() : undefined;
    if (!id || !name || code === undefined || typeof r.held !== 'boolean' || seen.has(id)) return null;
    seen.add(id);
    out.push({ id, name, code, held: r.held });
  }
  return out;
}

/**
 * Vòng 18 S2: kiểm tra tập vai trò sắp ghi TRƯỚC khi gọi backend.
 * Service gốc UpdateUserRole (Center UserRoleAuthDmnService) lọc
 * thầm roleId không thuộc tổ chức rồi vẫn trả thành công — gửi id
 * lạ sẽ thành success giả và tập thật lệch ý người dùng. Vì vậy
 * BFF chặn: id rỗng/đệm khoảng trắng, trùng, hoặc không nằm trong
 * danh sách vai trò của tổ chức phiên đều lỗi. Tập rỗng hợp lệ
 * (gỡ hết vai trò, đúng gốc).
 */
export function validateRoleAssignment(
  roleIds: unknown,
  options: readonly RoleOption[],
): { ok: true; roleIds: string[] } | { ok: false; error: string } {
  if (!Array.isArray(roleIds)) return { ok: false, error: 'Danh sách vai trò không hợp lệ' };
  const known = new Set(options.map((o) => o.id));
  const seen = new Set<string>();
  for (const v of roleIds) {
    if (typeof v !== 'string' || !v || v !== v.trim()) {
      return { ok: false, error: 'Danh sách vai trò không hợp lệ' };
    }
    if (seen.has(v)) return { ok: false, error: 'Danh sách vai trò bị trùng' };
    if (!known.has(v)) {
      return { ok: false, error: 'Có vai trò không thuộc tổ chức hiện tại, vui lòng tải lại danh sách vai trò' };
    }
    seen.add(v);
  }
  return { ok: true, roleIds: [...seen] };
}

/**
 * Vòng 19 S3: chốt tập gốc (optimistic concurrency) cho ghi vai
 * trò. UpdateUserRole thay TOÀN BỘ tập đang giữ, nên lưu từ danh
 * sách đã tải cũ sẽ gỡ thầm vai trò vừa được gán thêm ở nơi khác
 * trong lúc chờ (tóm tắt thêm/gỡ xác nhận cũng tính trên tập cũ).
 * Client gửi kèm baseHeldIds = tập held lúc tải danh sách; BFF so
 * với tập held hiện tại đọc ngay trước khi ghi: lệch -> 409 không
 * ghi, tải lại rồi xác nhận lại (dọn về tập rỗng vẫn làm được sau
 * khi tải lại, không bị khóa cứng). baseHeldIds vắng mặt giữ hợp
 * đồng vòng 18 cho caller trực tiếp đã confirm:true; có mặt mà
 * sai kiểu/trùng là 'invalid' (400), khác tập hiện tại — kể cả vai
 * trò gốc vừa bị tắt/xóa nên không còn trong options — là
 * 'mismatch' (409), không đòi base phải là tập con của options.
 */
export function checkBaseHeldSet(
  baseHeldIds: unknown,
  options: readonly RoleOption[],
): 'match' | 'mismatch' | 'invalid' {
  if (!Array.isArray(baseHeldIds)) return 'invalid';
  const base = new Set<string>();
  for (const v of baseHeldIds) {
    if (typeof v !== 'string' || !v || v !== v.trim() || base.has(v)) return 'invalid';
    base.add(v);
  }
  const held = options.filter((o) => o.held);
  if (held.length !== base.size) return 'mismatch';
  return held.every((o) => base.has(o.id)) ? 'match' : 'mismatch';
}

/**
 * Vòng 20 S2: phía client đối chiếu tập held BFF trả về sau ghi
 * với đúng tập đã gửi trước khi hiện thành công — BFF đã đọc lại
 * đối chiếu phía server, nhưng phản hồi ok:true lệch tập (proxy/
 * BFF hỏng) trước đây vẫn hiện thông báo thành công và mục "Vai
 * trò đang giữ" sai. Trùng id ở một trong hai phía là lệch, không khớp
 * thầm nhờ Set.
 */
export function roleIdSetMatches(
  actualIds: readonly string[],
  expectedIds: readonly string[],
): boolean {
  if (actualIds.length !== expectedIds.length) return false;
  const actual = new Set(actualIds);
  const expected = new Set(expectedIds);
  if (actual.size !== actualIds.length || expected.size !== expectedIds.length) {
    return false;
  }
  return expectedIds.every((id) => actual.has(id));
}
