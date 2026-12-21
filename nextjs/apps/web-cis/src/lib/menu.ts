import { z } from 'zod';
import { firstNonBlank, parseDecimalNumber } from './text-normalize';

/**
 * Menu thật từ BaseAPI `POST api/System/GetMenuListbyAppId` (dot-54, #59).
 * Helper THUẦN (không import `node:*`) để cả BFF (server) lẫn component
 * sidebar (client) đều dùng được — theo bài học dot-53: đừng để client
 * component import file chứa `node:crypto`.
 *
 * Dữ liệu thật đã probe 2026-12-13 (GetUserToken 000000 → GetMenuListbyAppId):
 * - CIS: 69 node, 10 nhóm gốc; EMR: 17 node, 4 nhóm gốc; tất cả zt=1.
 * - Tên mục giữ nguyên dữ liệu gốc của vendor (chưa có dấu), KHÔNG tự thêm
 *   dấu hay dịch lại. Thứ tự giữ nguyên thứ tự BaseAPI trả (service
 *   `OrderBy(px)`; px null khá nhiều nên không tự sắp xếp lại).
 * - CIS có 1 node mồ côi ('Mau', parentId không có trong danh sách trả về —
 *   nhóm cha "Quan ly he thong" đã bị service loại trừ) → xếp riêng vào
 *   `orphans`, hiển thị rõ, không tự gắn vào nhóm khác.
 */

/** 1 node SysModuleVO (wire camelCase, xem SysModuleVO trong Base.Domain). */
// dot-1640: id/name số (kiểu thật vendor hay trả int như E4/E5)
// từng làm normalizeMenuNode ném và vỡ toàn bộ menu vì 1 node.
const menuStr = z
  // Thiếu id/name vẫn ném như cũ (node không danh tính/tên là dữ
  // liệu hỏng tường minh); object/mảng có mặt thì thành rỗng.
  .union([
    z.string(),
    z.number(),
    z.boolean(),
    z.array(z.unknown()),
    z.object({}).passthrough(),
  ])
  // dot-1662: id/name boolean/NaN từng hiện 'true'/'NaN' làm mục
  // menu thật; sai kiểu thành rỗng để hiện '—'/mồ côi tường minh.
  // dot-1756: id/name object/mảng từng ném vỡ toàn bộ menu như
  // px boolean; mọi sai kiểu đều thành rỗng, không vỡ 1 node.
  .transform((v) =>
    typeof v === 'string' ||
    (typeof v === 'number' && Number.isFinite(v))
      ? String(v)
      : '',
  );
// dot-1652: các field chuỗi còn lại cùng họ id/name dot-1640 —
// parentId/code/zt số từng làm normalizeMenuNode ném vỡ toàn menu;
// px chuỗi số cũng vậy. Ép về đúng kiểu hiển thị/so khớp.
// dot-1756: menuOptStr boolean/object từng thành '' (menuStr) hoặc
// ném vỡ menu; boolean không phải mã/tên nên thành null như optStr
// catalog/users dot-1662 (parentId null vẫn là gốc, urlAddress null
// vẫn ẩn ghi chú như '' cũ).
const menuOptStr = z
  .unknown()
  .optional()
  .transform((v) =>
    v === undefined
      ? undefined
      : typeof v === 'string' ||
          (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
const menuPx = z
  .unknown()
  .optional()
  .transform((v) => {
    if (v === null || v === undefined) return v;
    // dot-1756: px boolean/object từng ném vỡ toàn menu (union chỉ
    // number|string); px '+5'/'.5'/'5.' từng thành null như thiếu.
    return parseDecimalNumber(v);
  });
export const MenuNodeSchema = z.object({
  id: menuStr,
  organizeId: menuOptStr,
  parentId: menuOptStr,
  name: menuStr,
  enName: menuOptStr,
  code: menuOptStr,
  appId: menuOptStr,
  icon: menuOptStr,
  urlAddress: menuOptStr,
  target: menuOptStr,
  px: menuPx,
  description: menuOptStr,
  zt: menuOptStr,
});
export type MenuNode = z.infer<typeof MenuNodeSchema>;

export function normalizeMenuNode(raw: unknown): MenuNode {
  return MenuNodeSchema.parse(raw);
}

/**
 * Nhãn tổ chức hiện tại ở RealMenu (dot-1578): tên chỉ-khoảng-trắng
 * không chặn fallback mã cắt ngắn, mã đệm trim trước khi cắt 8 ký tự
 * (trước đây slice nguyên văn nên mã đệm hiện khoảng trắng + thiếu
 * ký tự), cả hai trống -> '—'.
 */
export function orgStatusLabel(
  organizeName: string | null | undefined,
  organizeId: string | null | undefined,
): string {
  const name = firstNonBlank(organizeName);
  if (name) return name;
  const id = firstNonBlank(organizeId);
  // dot-1652: mã ngắn <=8 ký tự hiện nguyên văn — trước đây 'abc'
  // thành 'abc…' như bị cắt ngắn dù không thiếu ký tự nào.
  if (!id) return '—';
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

/**
 * Quy tắc nhóm workspace — suy từ tên nhóm GỐC thật (node parentId null):
 * 1. tên chứa "ngoai tru" → Khám ngoại trú
 * 2. tên chứa "noi tru" → Nội trú
 * 3. tên chứa "vat tu" / "thuoc" / "duoc" → Dược / Vật tư
 * 4. tên chứa "vien phi" / "thu phi" → Viện phí
 * 5. tên chứa "tu xa" → Khám từ xa
 * 6. tên chứa "benh an" → Bệnh án
 * 7. tên chứa "dieu duong" → Điều dưỡng
 * 8. còn lại → Quản trị, mẫu & kỹ thuật
 * Thứ tự quy tắc quan trọng: vd "Benh an noi tru" → Nội trú (quy tắc 2
 * trước quy tắc 6); "Benh an ngoai tru" → Khám ngoại trú (quy tắc 1 trước 6).
 * Nhóm xuất hiện theo thứ tự nhóm gốc đầu tiên gặp — không sắp xếp lại.
 */
export function workspaceOf(rootName: string): string {
  // dot-1607: gộp khoảng trắng liên tiếp + bỏ dấu — tên gốc 'Noi  tru'
  // (2 dấu cách) hoặc đã dịch 'Nội trú' từng rơi nhóm Quản trị.
  const n = rootName
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ');
  // dot-1662: khớp theo ranh giới từ — 'noi truong'/'duoc lieu'
  // chứa chuỗi con từng xếp nhầm nhóm Nội trú/Dược.
  const has = (phrase: string) =>
    new RegExp(`(^|[^a-z0-9])${phrase}([^a-z0-9]|$)`).test(n);
  if (has('ngoai tru')) return 'Khám ngoại trú';
  if (has('noi tru')) return 'Nội trú';
  if (has('vat tu') || has('thuoc') || has('duoc')) return 'Dược / Vật tư';
  if (has('vien phi') || has('thu phi')) return 'Viện phí';
  if (has('tu xa')) return 'Khám từ xa';
  if (has('benh an')) return 'Bệnh án';
  if (has('dieu duong')) return 'Điều dưỡng';
  return 'Quản trị, mẫu & kỹ thuật';
}

export interface MenuRootGroup {
  node: MenuNode;
  children: MenuNode[];
}
export interface WorkspaceGroup {
  workspace: string;
  roots: MenuRootGroup[];
}

/**
 * Nhóm cây menu phẳng thành nhóm workspace; node mồ côi tách riêng.
 * dot-1563: id/parentId trim hai phía (parentId chỉ-khoảng-trắng là
 * gốc, cha đệm ' id ' vẫn khớp con); node sâu hơn 2 cấp hiện dưới
 * gốc tổ tiên theo thứ tự DFS (trước đây node cháu có cha trong danh
 * sách nên không mồ côi, nhưng chỉ con trực tiếp của gốc được render
 * nên cháu biến mất im lặng); node vòng cha (không tới được gốc nào)
 * vào orphans hiện rõ thay vì biến mất.
 */
export function groupMenuByWorkspace(nodes: MenuNode[]): { groups: WorkspaceGroup[]; orphans: MenuNode[] } {
  const idKey = (n: MenuNode): string => (n.id ?? '').trim();
  const parentKey = (n: MenuNode): string => (n.parentId ?? '').trim();
  const ids = new Set(nodes.map(idKey).filter((id) => id !== ''));
  const roots = nodes.filter((n) => parentKey(n) === '');
  const childrenByParent = new Map<string, MenuNode[]>();
  for (const n of nodes) {
    const parent = parentKey(n);
    if (parent !== '' && ids.has(parent)) {
      const arr = childrenByParent.get(parent) ?? [];
      arr.push(n);
      childrenByParent.set(parent, arr);
    }
  }
  const reached = new Set<MenuNode>(roots);
  const descendantsOf = (root: MenuNode): MenuNode[] => {
    const out: MenuNode[] = [];
    const seen = new Set<MenuNode>([root]);
    // dot-1662: duyệt DFS bằng stack tường minh — cây menu sâu
    // bất thường từng đệ quy tràn stack vỡ cả sidebar.
    const stack: { parent: MenuNode; index: number }[] = [
      { parent: root, index: 0 },
    ];
    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      const children = childrenByParent.get(idKey(frame.parent)) ?? [];
      if (frame.index >= children.length) {
        stack.pop();
        continue;
      }
      const child = children[frame.index++];
      // dot-1652: 2 gốc trùng id từng nhân đôi toàn bộ con dưới cả
      // hai gốc; con đã hiện dưới gốc trước không hiện lại.
      if (seen.has(child) || reached.has(child)) continue;
      seen.add(child);
      reached.add(child);
      out.push(child);
      stack.push({ parent: child, index: 0 });
    }
    return out;
  };
  const groups: WorkspaceGroup[] = [];
  for (const root of roots) {
    const workspace = workspaceOf(root.name ?? '');
    let g = groups.find((x) => x.workspace === workspace);
    if (!g) {
      g = { workspace, roots: [] };
      groups.push(g);
    }
    g.roots.push({ node: root, children: descendantsOf(root) });
  }
  const orphans = nodes.filter((n) => !reached.has(n));
  return { groups, orphans };
}

/**
 * dot-2134 (đồng bộ menuPayloadState or/pds/emr dot-2133, giữ
 * semantics CIS): payload BFF GET /api/menu là
 * {nodes: MenuNode[], total: nodes.length, appId: string,
 * organizeId: string|null, organizeName: string|null} (BaseAPI
 * GetMenuListbyAppId, BFF normalizeMenuNode + total=nodes.length).
 * Client trước đây chỉ guard ok===true + nodes là mảng +
 * safeCount(total, nodes.length): total 999/chuỗi '12' lớn hơn
 * node thật hiện đếm giả, 1 node rác (null/thiếu id/name) ném vỡ
 * cả cây menu ở RealMenuTree, organizeId/organizeName object
 * lọt qua cast trần. Nay: data sai shape -> null (caller throw
 * lỗi, không rỗng giả); lọc node rác riêng qua normalizeMenuNode
 * CIS (id/name số hữu hạn -> chuỗi dot-1640, sai kiểu -> rỗng
 * dot-1662/1756, thiếu id/name vẫn ném nên bị lọc — không bịa
 * danh tính); total đếm lại từ node thật đã lọc (BFF
 * total=nodes.length, không tin total trần — total 0 khi rỗng
 * thật vẫn 0); appId/organizeId/organizeName rác/trắng ->
 * ''/null/null (nullable giữ null, orgStatusLabel fallback cũ).
 */
export interface MenuPayloadState {
  nodes: MenuNode[];
  total: number;
  appId: string;
  organizeId: string | null;
  organizeName: string | null;
}

export function menuPayloadState(data: unknown): MenuPayloadState | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.nodes)) return null;
  const nodes: MenuNode[] = [];
  for (const raw of d.nodes) {
    try {
      nodes.push(normalizeMenuNode(raw));
    } catch {
      // Node rác bỏ riêng, không vỡ cả menu như map trần trước đây.
    }
  }
  const textOrNull = (v: unknown): string | null =>
    typeof v === 'string' && v.trim() ? v.trim() : null;
  return {
    nodes,
    total: nodes.length,
    appId: textOrNull(d.appId) ?? '',
    organizeId: textOrNull(d.organizeId),
    organizeName: textOrNull(d.organizeName),
  };
}
