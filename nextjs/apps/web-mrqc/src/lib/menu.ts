/**
 * Kiểu + helper THUẦN cho menu thật (SysModuleVO qua BaseAPI
 * POST api/system/GetMenuListbyAppId) — KHÔNG import node:* hay ApiClient,
 * để client component (Shell) dùng được (bài học dot-53: import baseapi.ts
 * từ client gây lỗi webpack node:crypto).
 *
 * Nguồn field (đã verify sống dot-54): node trả về camelCase
 * {id, organizeId, parentId, name, enName, code, appId, icon, urlAddress,
 * target ('expand' = nhóm cha / 'iframe' = mục lá), px, description, zt}.
 * Tên node là dữ liệu vendor KHÔNG dấu — hiển thị nguyên văn, không tự
 * dịch/thêm dấu.
 */

import { normalizeSearchText } from './browse-filter';
import { hasNonNullSecretField } from './strip-payload';

export interface MenuNode {
  id: string;
  parentId: string | null;
  name: string;
  urlAddress: string;
  target: string;
}

// dot-2067: alias đầu rác (mảng/object/bool/số) hoặc chỉ-khoảng-trắng
// từng chặn alias thật phía sau qua `??` (id ['m1'] + Id 'm1' thành
// id '' mất node, name trắng che Name thật) — lấy chuỗi không trống
// đầu tiên, trim đệm cột char. Số vẫn không thành mã/tên (hợp đồng cũ).
const pickString = (...values: unknown[]): string => {
  for (const v of values) {
    if (typeof v !== 'string') continue;
    const s = v.trim();
    if (s !== '') return s;
  }
  return '';
};
// dot-2067: id/parentId 'Infinity'/'NaN' dạng chữ không phải mã thật
// (mẫu identityText CIS/SSO dot-2064); tên/url/target giữ nguyên văn.
const pickId = (...values: unknown[]): string => {
  for (const v of values) {
    const s = pickString(v);
    if (s !== '' && !/^[+-]?(Infinity|NaN)$/.test(s)) return s;
  }
  return '';
};

/**
 * Chuẩn hóa 1 node menu — chấp nhận cả camelCase lẫn PascalCase.
 * mrqc r9 s4: pick-field từng drop thầm field bí mật non-null
 * (kể cả biến thể khóa/lồng/chuỗi JSON/giấu trong field sai kiểu)
 * rồi trả node thành công giả — đường server đã được
 * SysModuleRowSchema guard nhưng Shell client gọi helper này trực
 * tiếp. Nay fail-closed throw (Shell .catch hiện menuFailed,
 * /api/menu lỗi tường minh) như họ passthrough/validator vòng
 * 4-8; bí mật null/thiếu, []/0/false nghiệp vụ thật, extra lành
 * tính và menu thật SysModuleVO giữ nguyên.
 */
export function normalizeMenuNode(raw: unknown): MenuNode {
  if (hasNonNullSecretField(raw)) {
    throw new Error('dữ liệu menu chứa field bí mật không hợp lệ');
  }
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    id: pickId(r.id, r.Id),
    parentId: pickId(r.parentId, r.ParentId) || null,
    name: pickString(r.name, r.Name),
    urlAddress: pickString(r.urlAddress, r.UrlAddress, r.url, r.Url),
    target: pickString(r.target, r.Target),
  };
}

/** Nhóm workspace — suy từ tên node thật (xem báo cáo dot-54). */
export type Workspace = 'Ngoại trú' | 'Nội trú' | 'Viện phí' | 'Dược' | 'Chung';

export const WORKSPACE_ORDER: Workspace[] = ['Ngoại trú', 'Nội trú', 'Viện phí', 'Dược', 'Chung'];

/**
 * Xếp 1 tên node vào workspace. Thứ tự ưu tiên cố định (tên chứa nhiều từ
 * khóa thì nhóm đầu tiên thắng): 'ngoai tru' → 'noi tru' → 'thu phi' /
 * 'chi phi' / 'vien phi' → 'duoc' / 'thuoc' → còn lại 'Chung'.
 * So khớp không phân biệt dấu/hoa-thường (tên vendor hiện không dấu nhưng
 * vẫn chuẩn hóa để dữ liệu sau này có dấu cũng xếp đúng).
 */
export function workspaceOf(name: string): Workspace {
  const norm = normalizeSearchText(name ?? '');
  if (norm.includes('ngoai tru')) return 'Ngoại trú';
  if (norm.includes('noi tru')) return 'Nội trú';
  if (norm.includes('thu phi') || norm.includes('chi phi') || norm.includes('vien phi')) return 'Viện phí';
  if (norm.includes('duoc') || norm.includes('thuoc')) return 'Dược';
  return 'Chung';
}

export interface MenuGroup {
  /** Id node gốc; null = nhóm các mục mồ côi (cha không có trong danh sách). */
  rootId: string | null;
  rootName: string;
  items: MenuNode[];
}

export interface WorkspaceSection {
  workspace: Workspace;
  groups: MenuGroup[];
}

/**
 * Nhóm node thật theo workspace → nhóm con theo node gốc (cha).
 * - Section theo WORKSPACE_ORDER, chỉ section có nhóm mới trả về.
 * - Workspace tính theo tên TỪNG MỤC CON (không phải tên root): con của cùng
 *   1 root có thể rải ra nhiều workspace (vd con của 'Bao cao Quan ly' có cả
 *   Ngoại trú / Nội trú / Chung) — root đó xuất hiện lại ở mỗi section với
 *   đúng các con thuộc section đó, giữ thứ tự API.
 * - Node gốc (target 'expand' hoặc có con) là tiêu đề nhóm, không đếm là mục;
 *   node gốc không có con vẫn hiện tiêu đề kèm '(chưa có mục con)' ở
 *   workspace suy từ chính tên root.
 * - Node mồ côi (parentId trỏ tới Id không có trong danh sách) vào nhóm
 *   'Mục chưa rõ nhóm gốc' trong đúng workspace của nó — không giấu dữ liệu.
 */
export function groupMenuByWorkspace(nodes: MenuNode[]): WorkspaceSection[] {
  // dot-1928: id/parentId là chuỗi nguyên văn từ BaseAPI
  // (normalizeMenuNode asString không trim) — cột char đệm khiến
  // parentId 'x   ' trượt id 'x' thành mồ côi, parentId toàn khoảng
  // trắng thành mồ côi thay vì gốc. Nay khóa ghép trim cả hai phía
  // (như buildBllxTree dot-1876); node/rootId giữ nguyên văn, không
  // gộp hoa/thường.
  const keyOf = (v: string | null | undefined): string => (v ?? '').trim();
  const knownIds = new Set(nodes.map((n) => keyOf(n.id)));
  const childrenOf = new Map<string, MenuNode[]>();
  const orphans: MenuNode[] = [];
  const roots: MenuNode[] = [];
  for (const n of nodes) {
    const parentKey = keyOf(n.parentId);
    if (parentKey === '') {
      roots.push(n);
      continue;
    }
    if (!knownIds.has(parentKey)) {
      orphans.push(n);
      continue;
    }
    const list = childrenOf.get(parentKey);
    if (list) list.push(n);
    else childrenOf.set(parentKey, [n]);
  }
  const sections = new Map<Workspace, MenuGroup[]>();
  const pushGroup = (ws: Workspace, g: MenuGroup) => {
    const list = sections.get(ws);
    if (list) list.push(g);
    else sections.set(ws, [g]);
  };
  // dot-1928: hai root trùng id sau trim cùng nhận một danh sách con
  // làm mục con hiện/đếm hai lần — chỉ root đầu tiên của mỗi id đã
  // trim nhận con, root trùng sau vẫn hiện tiêu đề không con.
  const claimedRoots = new Set<string>();
  for (const r of roots) {
    const rootKey = keyOf(r.id);
    const children = rootKey !== '' && !claimedRoots.has(rootKey) ? childrenOf.get(rootKey) ?? [] : [];
    if (rootKey !== '') claimedRoots.add(rootKey);
    if (children.length === 0) {
      pushGroup(workspaceOf(r.name), { rootId: r.id, rootName: r.name, items: [] });
      continue;
    }
    for (const ws of WORKSPACE_ORDER) {
      const items = children.filter((c) => workspaceOf(c.name) === ws);
      if (items.length > 0) pushGroup(ws, { rootId: r.id, rootName: r.name, items });
    }
  }
  if (orphans.length > 0) {
    // Orphan có thể thuộc nhiều workspace: nhóm theo từng workspace.
    const byWs = new Map<Workspace, MenuNode[]>();
    for (const o of orphans) {
      const ws = workspaceOf(o.name);
      const list = byWs.get(ws);
      if (list) list.push(o);
      else byWs.set(ws, [o]);
    }
    for (const ws of WORKSPACE_ORDER) {
      const list = byWs.get(ws);
      if (list) pushGroup(ws, { rootId: null, rootName: 'Mục chưa rõ nhóm gốc', items: list });
    }
  }
  return WORKSPACE_ORDER.filter((ws) => sections.has(ws)).map((ws) => ({
    workspace: ws,
    groups: sections.get(ws) ?? [],
  }));
}
