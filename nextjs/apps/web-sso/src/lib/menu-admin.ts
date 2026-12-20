import { z } from 'zod';

/**
 * Helper quản trị menu/org/user SSO P2 — dot-63 (#85).
 *
 * Nguồn thật (probe dot-63, raw JSON /tmp/dot63-probe):
 * - `GetMenuListbyAppId` His.SSO → 200 node / 27 root (parentId null);
 *   CIS → 69 node / 10 root. `GetMenuList` theo role → 88 node / 44 distinct
 *   (trùng đúng 2× — BẮT BUỘC dedupe theo `id`).
 * - `GetSysUserPage` → total 6 user, 5/trang.
 *
 * LƯU Ý BẢO MẬT: dữ liệu thô `SysUserVO` còn kèm `userPassword` /
 * `userSecretkey` (demo null) — `normalizeSysUser` LOẠI HẲN 2 field này,
 * không bao giờ trả ra browser.
 */

// ---- SysModuleVO (14 field, xem Base.Domain) ----
// dot-2076 (mẫu dot-2073/2074/2075): inline nullable cũ ném vỡ cả
// danh sách/envelope vì 1 field sai kiểu, z.number() còn cho
// Infinity/NaN lọt thành số giả. Chỉ chuỗi thật (nguyên văn) + số
// hữu hạn mới thành chuỗi, chỉ số hữu hạn thật mới là số; bool/
// Infinity/NaN/object/mảng -> null (thiếu), null/thiếu giữ nguyên.
const optStr = z
  .unknown()
  .optional()
  .transform((v): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
const optNum = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isFinite(v)
        ? v
        : null,
  );
export const MenuNodeSchema = z.object({
  id: z.string(),
  organizeId: optStr,
  parentId: optStr,
  name: z.string(),
  enName: optStr,
  code: optStr,
  appId: optStr,
  icon: optStr,
  urlAddress: optStr,
  target: optStr,
  px: optNum,
  description: optStr,
  zt: optStr,
});
export type MenuNode = z.infer<typeof MenuNodeSchema>;

export function normalizeMenuNode(raw: unknown): MenuNode {
  return MenuNodeSchema.parse(raw);
}

/**
 * Nhãn cột "Cách mở" (dot-1380): giá trị thô `target` là enum kỹ thuật
 * (expand/iframe/open/blank/subpage/toplocation) — nhãn tiếng Việt đúng
 * select Target ở view gốc SSO `SysManage/SysModule/Form.cshtml` và option
 * MenuWriteClient. Giá trị lạ giữ mã trong ngoặc để quản trị chẩn đoán,
 * không bịa nhãn; payload/logic mở menu không đổi.
 */
export function menuTargetLabel(target: string | null | undefined): string {
  switch (target) {
    case 'expand': return 'Không có trang';
    case 'iframe': return 'Trang khung';
    case 'open': return 'Trang bật lên';
    case 'blank': return 'Cửa sổ mới';
    case 'subpage': return 'Trang con';
    case 'toplocation': return 'Cửa sổ hiện tại';
    case null:
    case undefined:
    case '': return '—';
    default: return `Không rõ (${target})`;
  }
}

/**
 * Nhãn trạng thái `zt` duy nhất toàn web-sso (dot-1380 + dot-1388):
 * gốc SSO checkbox "có hiệu lực" (Form SysModule/SysRole), lưới gốc
 * toggle-on khi "1", còn lại toggle-off — cùng semantics ở menu, vai trò,
 * người dùng và ứng dụng (server chỉ trả zt=1). dot-1388 thống nhất
 * zt="1" là "Đang hoạt động" theo RoleClient/apps/checkbox, bỏ nhãn
 * "Đang dùng" dot-1380 ở lưới menu/người dùng. Mọi bề mặt hiển thị zt
 * phải qua helper này, không hard-code nhãn. Giá trị lạ giữ mã trong
 * ngoặc; rỗng → "—" (không suy thành "Ngừng").
 */
export function ztLabel(zt: string | null | undefined): string {
  if (zt === '1') return 'Đang hoạt động';
  if (zt === '0') return 'Ngừng';
  if (zt === null || zt === undefined || zt === '') return '—';
  return `Không rõ (${zt})`;
}

export interface MenuTreeNode extends MenuNode {
  children: MenuTreeNode[];
}

export interface MenuTree {
  /** Node gốc thật (parentId null) — demo SSO: 27. */
  roots: MenuTreeNode[];
  /**
   * Node mồ côi: parentId khác null nhưng không có trong danh sách trả về
   * (demo SSO: 21 — cha nằm ngoài 200 node, vd bị loại bởi ValidLimit /
   * exclusion subtree "Quan ly he thong"). Hiện riêng, không giấu, không
   * tự gắn vào gốc khác.
   */
  orphans: MenuNode[];
}

/** Dựng cây từ list phẳng theo `parentId`. Không sắp xếp lại thứ tự gốc. */
export function buildMenuTree(nodes: MenuNode[]): MenuTree {
  const byId = new Map<string, MenuTreeNode>();
  for (const n of nodes) {
    if (!byId.has(n.id)) byId.set(n.id, { ...n, children: [] });
  }
  const roots: MenuTreeNode[] = [];
  const orphans: MenuNode[] = [];
  for (const n of nodes) {
    const node = byId.get(n.id);
    if (!node) continue;
    if (!n.parentId) {
      if (!roots.includes(node)) roots.push(node);
    } else {
      const parent = byId.get(n.parentId);
      if (parent) {
        if (!parent.children.includes(node)) parent.children.push(node);
      } else {
        if (!orphans.some((o) => o.id === n.id)) orphans.push(n);
      }
    }
  }
  return { roots, orphans };
}

/** Đếm tổng node trong cây (gốc + mọi cấp con). */
export function countTreeNodes(roots: MenuTreeNode[]): number {
  let total = 0;
  const walk = (list: MenuTreeNode[]) => {
    for (const n of list) {
      total += 1;
      walk(n.children);
    }
  };
  walk(roots);
  return total;
}

/**
 * Dedupe theo `id`, giữ bản đầu tiên — bắt buộc cho `GetMenuList` (demo:
 * 88 node → 44 distinct, trùng đúng 2×).
 */
export function dedupeMenuNodes(nodes: MenuNode[]): MenuNode[] {
  const seen = new Set<string>();
  const out: MenuNode[] = [];
  for (const n of nodes) {
    if (seen.has(n.id)) continue;
    seen.add(n.id);
    out.push(n);
  }
  return out;
}

/**
 * Lọc theo tên — tương đương `Where Name.Contains` phía SSO
 * (`GetTreeGridJson` nhánh non-root). So khớp không phân biệt hoa/thường
 * để tìm kiếm thân thiện; ghi rõ đây là lọc client-side ở BFF.
 */
export function filterMenuByKeyword(nodes: MenuNode[], keyword: string): MenuNode[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return nodes;
  return nodes.filter((n) => n.name.toLowerCase().includes(q));
}

// ---- Đồng bộ menu theo app (mục 3) ----

export interface MenuSyncRow extends MenuNode {
  /** true khi cặp {name, urlAddress} có trong lưới menu theo role. */
  isSync: boolean;
}

/** Khóa join {Name, UrlAddress} — tách bằng NUL để tên chứa khoảng trắng không gây va chạm. */
function menuSyncKey(n: MenuNode): string {
  return `${n.name}\u0000${n.urlAddress ?? ''}`;
}

/**
 * Join như code SSO (`GetAppMenuTreeGridJson`): GroupJoin lưới menu theo app
 * với lưới menu theo role theo cặp `{Name, UrlAddress}`.
 * Demo CIS: 69 dòng, sync=0 / nonsync=69 → với ShowSync=false (mặc định
 * SSO) hiện đủ 69 dòng, IsSync=false toàn bộ.
 * Caveat: join theo tên+URL nên tên trùng / URL đổi làm lệch cờ sync — hiển
 * thị đúng cờ tính được, không suy thêm.
 */
export function joinMenuSync(appNodes: MenuNode[], roleNodes: MenuNode[]): MenuSyncRow[] {
  const roleKeys = new Set(roleNodes.map((n) => menuSyncKey(n)));
  return appNodes.map((n) => ({
    ...n,
    isSync: roleKeys.has(menuSyncKey(n)),
  }));
}

// ---- Người dùng (mục 6) ----

// dot-2076: bool .NET thật + cờ vendor 1/0 (số/chuỗi '1'/'0' — CIS
// dot-1652 locked/yjbz 1/0 từng vỡ cả danh sách) giữ semantics;
// 'true'/'false'/Infinity/NaN/số khác/object/mảng là rác -> null
// (không rõ) thay vì ném vỡ danh sách hay thành cờ giả trên hiển thị
// khóa tài khoản/khoa kỹ thuật/thuốc lẻ. null/thiếu giữ nguyên.
const optBool = z
  .unknown()
  .optional()
  .transform((v): boolean | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'boolean'
        ? v
        : v === 1 || (typeof v === 'string' && v.trim() === '1')
          ? true
          : v === 0 || (typeof v === 'string' && v.trim() === '0')
            ? false
            : null,
  );
export const SysUserRowSchema = z.object({
  id: z.string(),
  account: z.string(),
  name: optStr,
  gh: optStr,
  departmentCode: optStr,
  departmentName: optStr,
  locked: optBool,
  zt: optStr,
  organizeId: optStr,
  organizeName: optStr,
  topOrganizeId: optStr,
  languageType: optStr,
});
export type SysUserRow = z.infer<typeof SysUserRowSchema>;

/**
 * Map `SysUserVO` thô → dòng an toàn cho browser. Chỉ lấy đúng 12 field đã
 * probe; LOẠI `userPassword` / `userSecretkey` (dù demo null) và mọi field
 * lạ khác — không passthrough.
 */
export function normalizeSysUser(raw: unknown): SysUserRow {
  const r = raw as Record<string, unknown>;
  return SysUserRowSchema.parse({
    id: r.id,
    account: r.account,
    name: r.name ?? null,
    gh: r.gh ?? null,
    departmentCode: r.departmentCode ?? null,
    departmentName: r.departmentName ?? null,
    locked: r.locked ?? null,
    zt: r.zt ?? null,
    organizeId: r.organizeId ?? null,
    organizeName: r.organizeName ?? null,
    topOrganizeId: r.topOrganizeId ?? null,
    languageType: r.languageType ?? null,
  });
}
