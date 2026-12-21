import { z } from 'zod';

/**
 * Menu thật từ BaseAPI `POST api/System/GetMenuListbyAppId` (dot-54, #59).
 * Helper THUẦN (không import `node:*`) để cả BFF (server) lẫn component
 * sidebar (client) đều dùng được — theo bài học dot-53: đừng để client
 * component import file chứa `node:crypto`.
 *
 * Dữ liệu thật đã probe 2026-12-13 (dot-107 probe-gate, app-token):
 * - PDS: 93 node, 11 nhóm gốc, 0 node mồ côi.
 * - OR: 17 node, 3 nhóm gốc, 2 node mồ côi ('Phau thuat Dang ky Tra cuu',
 *   'Tra cuu chi phi phau thuat' — parentId 39aa1f52… không có trong danh
 *   sách trả về, nhóm cha đã bị service loại trừ) — xếp riêng vào `orphans`.
 * - Tên mục giữ nguyên dữ liệu gốc của vendor (chưa có dấu), KHÔNG tự thêm
 *   dấu hay dịch lại. Thứ tự giữ nguyên thứ tự BaseAPI trả (service
 *   `OrderBy(px)`; px null khá nhiều nên không tự sắp xếp lại).
 */

/** 1 node SysModuleVO (wire camelCase, xem SysModuleVO trong Base.Domain). */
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
 * Dedupe node trùng theo id — giữ lần xuất hiện đầu tiên (bài học dot-54:
 * vendor trả trùng 2× ở một số portal; probe dot-107 thấy OR/PDS không trùng
 * lần này nhưng vẫn dedupe phòng thủ để sidebar không hiện mục trùng).
 */
export function dedupeMenuNodes(nodes: MenuNode[]): MenuNode[] {
  const seen = new Set<string>();
  return nodes.filter((n) => {
    if (seen.has(n.id)) return false;
    seen.add(n.id);
    return true;
  });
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
  const n = rootName.toLowerCase();
  if (n.includes('ngoai tru')) return 'Khám ngoại trú';
  if (n.includes('noi tru')) return 'Nội trú';
  if (n.includes('vat tu') || n.includes('thuoc') || n.includes('duoc')) return 'Dược / Vật tư';
  if (n.includes('vien phi') || n.includes('thu phi')) return 'Viện phí';
  if (n.includes('tu xa')) return 'Khám từ xa';
  if (n.includes('benh an')) return 'Bệnh án';
  if (n.includes('dieu duong')) return 'Điều dưỡng';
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

/** Nhóm cây menu phẳng thành nhóm workspace; node mồ côi tách riêng. */
export function groupMenuByWorkspace(nodes: MenuNode[]): { groups: WorkspaceGroup[]; orphans: MenuNode[] } {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const roots = nodes.filter((n) => !n.parentId);
  const orphans = nodes.filter((n) => n.parentId && !byId.has(n.parentId));
  const childrenByParent = new Map<string, MenuNode[]>();
  for (const n of nodes) {
    if (n.parentId && byId.has(n.parentId)) {
      const arr = childrenByParent.get(n.parentId) ?? [];
      arr.push(n);
      childrenByParent.set(n.parentId, arr);
    }
  }
  const groups: WorkspaceGroup[] = [];
  for (const root of roots) {
    const workspace = workspaceOf(root.name ?? '');
    let g = groups.find((x) => x.workspace === workspace);
    if (!g) {
      g = { workspace, roots: [] };
      groups.push(g);
    }
    g.roots.push({ node: root, children: childrenByParent.get(root.id) ?? [] });
  }
  return { groups, orphans };
}
/**
 * dot-2133 (mẫu CIS RealMenu dot-1619/2047 + drugDictPageState
 * dot-2129): payload BFF GET /api/menu là
 * {nodes: MenuNode[], total: nodes.length, appId: string,
 * organizeId: string|null, organizeName: string|null} (BaseAPI
 * GetMenuListbyAppId, BFF normalizeMenuNode + total=nodes.length).
 * Client trước đây setPayload(json.data) trần + envelope !json?.ok
 * nhận ok truthy ('false'/1): nodes không phải mảng vỡ sidebar,
 * total chuỗi/object/âm/lẻ hiện đếm giả, organizeName object vỡ
 * render, 1 node rác (null/id số/name object) ném vỡ cả cây menu.
 * Nay: data sai shape -> null (caller throw lỗi, không rỗng giả);
 * lọc node rác qua normalizeMenuNode, giữ node thật nguyên văn;
 * total đếm lại từ node thật đã lọc (BFF total=nodes.length, không
 * tin total trần — total 0 khi rỗng thật vẫn 0); appId/organizeId/
 * organizeName rác/trắng -> ''/null/null (nullable giữ null).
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
