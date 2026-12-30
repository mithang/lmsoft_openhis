import type { z } from 'zod';
import type { SysModuleRowSchema } from './baseapi';
import type { SysItemGroup } from './catalog';

/**
 * dot-2516 (review73 slice1, A020 ClientsData/GetClientsDataJson + X-03):
 * dựng lại đúng hợp đồng payload gốc .NET
 * (Newtouch.HIS.Base.HOSP.Web/Controllers/ClientsDataController.cs):
 *   { dataItems: { SysItems.Code: { detail Code: Name } },
 *     authorizeMenu: cây menu ChildNodes (root -> null) }
 * từ hai nguồn BaseAPI hiện có: GetMenuList (menu theo vai trò) +
 * GetItemDetailsList (từ điển, qua catalog.fetchSysItems).
 *
 * Đối chiếu gốc:
 * - Menu gốc GetMenuListByTopOrg: zt="1", Target != "subpage",
 *   OrderBy(px); ToMenuJson dựng cây từ ParentId == null, con lồng
 *   "ChildNodes", node mà chuỗi cha không chạm gốc (orphan/parentId
 *   rỗng/vòng) không xuất hiện trong cây. BaseAPI GetMenuList lọc
 *   tương đương (ValidLimit + subpage) nhưng nhánh non-admin KHÔNG
 *   sort px và AddRange hai đường quyền (session RoleIdList + re-resolve
 *   DB, tương đương fallback BHOSP-001) nên trùng node 2× — BFF phải
 *   sort px (null trước, như OrderBy .NET) + dedupe. Trùng id mà khác
 *   danh tính là lệch dữ liệu thật: fail-closed thay vì first-wins lặng
 *   như route menu cũ.
 * - dataItems gốc: Dictionary.Add theo Code loại rồi Code mục — trùng
 *   khóa ném lỗi; ở đây fail-closed tương đương, không ghi đè lặng.
 *   Khác biệt nguồn còn lại (residual, không tự promote): gốc lấy loại
 *   kể cả vô hiệu (SysItemsRepo.GetList không lọc zt) và root lấy mục
 *   chung OrganizeId="*" kể cả vô hiệu (GetCommonList), còn
 *   GetItemDetailsList chỉ zt="1" cho cả loại lẫn mục; non-root gốc
 *   GetListByOrgId lọc zt="1" + OrganizeId thuộc {org, "*"} khớp
 *   GetItemDetailsList. Admin/root gốc chỉ mục chung "*" — caller
 *   truyền organizeId="*" để khớp phạm vi đó.
 */
export type ClientsMenuRow = z.infer<typeof SysModuleRowSchema>;

export interface AuthorizeMenuNode extends ClientsMenuRow {
  ChildNodes: AuthorizeMenuNode[];
}

export class ClientsDataConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ClientsDataConflictError';
  }
}

const IDENTITY_FIELDS = [
  'organizeId',
  'parentId',
  'name',
  'enName',
  'code',
  'appId',
  'icon',
  'urlAddress',
  'target',
  'px',
  'description',
  'zt',
] as const;

/**
 * dot-2597 review100 (A020): Id menu là khóa cây ChildNodes +
 * moduleId phía A403 — '*'/phẩy/khoảng trắng/quá 200 là upstream
 * lệch spec, fail-closed như zt/subpage dot-2595 thay vì dựng cây
 * với khóa wildcard/khóa không khớp parentId thật.
 */
function isMenuId(v: unknown): v is string {
  return (
    typeof v === 'string' &&
    v !== '*' &&
    v.length <= 200 &&
    v.trim() === v &&
    v !== '' &&
    !/[\s,]/.test(v)
  );
}

function sameIdentity(a: ClientsMenuRow, b: ClientsMenuRow): boolean {
  return IDENTITY_FIELDS.every((f) => (a[f] ?? null) === (b[f] ?? null));
}

/**
 * dot-2610 review104 A020: trần rộng chống payload/đệ quy không giới
 * hạn khi upstream lệch spec (menu thật 58 dòng probe dot-2336, từ
 * điển 72 loại/388 mục probe dot-127 — trần gấp ~10-100×, không
 * chặn bệnh viện thật, chỉ chặn lệch spec/DoS nội bộ).
 */
export const MAX_MENU_ROWS = 5000;
export const MAX_MENU_DEPTH = 64;
export const MAX_DATA_ITEM_GROUPS = 2000;
export const MAX_DATA_ITEMS = 50000;

/**
 * dot-2610: chiếu allowlist đúng SysModuleVO 13 field. Schema menu
 * passthrough (dot-2336) nên field ngoài VO (audit creatorCode/
 * lastModifierCode/createTime, isOpenToOrg, ChildNodes tiêm…) trước
 * đây đi thẳng ra data + authorizeMenu và trùng id khác mỗi field
 * ngoài bị dedupe first-wins lặng. Chiếu trước dedupe: field ngoài
 * hợp đồng bị loại (không vỡ menu khi upstream thêm field), danh
 * tính thật vẫn so đủ 12 field + id.
 */
function projectMenuRow(row: ClientsMenuRow): ClientsMenuRow {
  return {
    id: row.id,
    organizeId: row.organizeId ?? null,
    parentId: row.parentId ?? null,
    name: row.name,
    enName: row.enName ?? null,
    code: row.code ?? null,
    appId: row.appId ?? null,
    icon: row.icon ?? null,
    urlAddress: row.urlAddress ?? null,
    target: row.target ?? null,
    px: row.px ?? null,
    description: row.description ?? null,
    zt: row.zt,
  };
}

/**
 * dot-2595 review99 A020: ?preload của /api/menu chỉ nhận vắng/0/1;
 * giá trị rác/rỗng hoặc trùng lệch nhau trả null để route 400 tường
 * minh thay vì nuốt thành không-preload 200 thiếu dataItems lặng
 * (client tưởng đã preload đủ payload gốc {dataItems, authorizeMenu}).
 */
export function parseMenuPreloadParam(params: URLSearchParams): boolean | null {
  const values = params.getAll('preload');
  if (values.length === 0) return false;
  if (values.some((v) => v !== values[0])) return null;
  if (values[0] === '1') return true;
  if (values[0] === '0') return false;
  return null;
}

/**
 * Dedupe trùng id giống hệt + sort px (null trước, ổn định) như
 * OrderBy gốc. dot-2610: sessionOrganizeId (route truyền cùng org
 * envelope svc, top-prefer) khóa phạm vi tổ chức — gốc non-admin
 * (SysModuleDmnService.cs:76-82) và BaseAPI GetMenuList
 * (SysConfigDmnService.cs:182) đều chỉ OrganizeId == null (dùng
 * chung) hoặc == org phiên, nên dòng cơ sở khác là upstream lệch
 * spec, fail-closed thay vì hiện menu cơ sở khác. Admin gốc HOSP
 * không lọc org nhưng nguồn BaseAPI hiện hành đã lọc — residual
 * nguồn, không nới ở BFF. '*'/trắng không bao giờ là dùng chung
 * (dùng chung là null) nên chặn kể cả khi caller không truyền org.
 */
export function normalizeMenuRows(
  rows: ClientsMenuRow[],
  sessionOrganizeId?: string | null,
): ClientsMenuRow[] {
  if (rows.length > MAX_MENU_ROWS) {
    throw new ClientsDataConflictError(
      `Menu vượt trần ${MAX_MENU_ROWS} dòng (${rows.length})`,
    );
  }
  const byId = new Map<string, ClientsMenuRow>();
  for (const rawRow of rows) {
    const row = projectMenuRow(rawRow);
    // dot-2595 review99 A020: gốc GetMenuListByTopOrg lọc zt="1" &&
    // Target != subpage (SysModuleDmnService.cs:47); schema menu vẫn
    // cho zt='0'/target='subpage' qua vì hợp lệ theo cột, nên upstream
    // lệch spec sẽ hiện node vô hiệu/subpage như menu thật. Fail-closed
    // tại BFF (route map 502 tường minh) thay vì lọc lặng che lệch.
    if (row.zt.trim() !== '1') {
      throw new ClientsDataConflictError(
        `Menu "${row.id}" có cờ hiệu lực khác 1 (gốc chỉ lấy zt=1)`,
      );
    }
    if (!isMenuId(row.id)) {
      throw new ClientsDataConflictError(
        `Menu có id không hợp lệ "${row.id}" (ký tự đại diện/phẩy/khoảng trắng)`,
      );
    }
    // parentId rỗng giữ orphan như ToMenuJson gốc; có giá trị mà
    // hỏng thì cây sẽ loại lặng node thật — báo lệch tường minh.
    if (
      row.parentId != null &&
      row.parentId.trim() !== '' &&
      !isMenuId(row.parentId)
    ) {
      throw new ClientsDataConflictError(
        `Menu "${row.id}" có parentId không hợp lệ "${row.parentId}"`,
      );
    }
    if (
      row.organizeId != null &&
      (row.organizeId.trim() === '' ||
        row.organizeId === '*' ||
        (sessionOrganizeId != null && row.organizeId !== sessionOrganizeId))
    ) {
      throw new ClientsDataConflictError(
        `Menu "${row.id}" thuộc tổ chức khác phạm vi phiên (organizeId="${row.organizeId}")`,
      );
    }
    if ((row.target ?? '').trim().toLowerCase() === 'subpage') {
      throw new ClientsDataConflictError(
        `Menu "${row.id}" là trang con (gốc loại khỏi authorizeMenu)`,
      );
    }
    const prev = byId.get(row.id);
    if (prev) {
      if (!sameIdentity(prev, row)) {
        throw new ClientsDataConflictError(
          `Menu trùng id "${row.id}" nhưng khác danh tính (name/parentId/url/px…)`,
        );
      }
      continue;
    }
    byId.set(row.id, row);
  }
  return [...byId.values()]
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const pa = a.row.px ?? null;
      const pb = b.row.px ?? null;
      if (pa === null && pb === null) return a.index - b.index;
      if (pa === null) return -1;
      if (pb === null) return 1;
      return pa - pb || a.index - b.index;
    })
    .map(({ row }) => row);
}

/**
 * Cây authorizeMenu như ToMenuJson gốc: gốc là ParentId == null
 * (null/thiếu), con khớp ParentId == Id cha, giữ thứ tự px từng cấp
 * (input đã normalize). Node không chạm được gốc (orphan, parentId
 * rỗng, tự cha, vòng cha) bị loại khỏi cây và đếm ở orphanCount —
 * gốc loại lặng, BFF đếm tường minh; vòng cha ở gốc đệ quy vô hạn,
 * ở đây loại an toàn thay vì treo.
 */
export function buildAuthorizeMenu(rows: ClientsMenuRow[]): {
  tree: AuthorizeMenuNode[];
  orphanCount: number;
} {
  const childrenByParent = new Map<string, ClientsMenuRow[]>();
  const roots: ClientsMenuRow[] = [];
  for (const row of rows) {
    if (row.parentId == null) {
      roots.push(row);
    } else {
      const siblings = childrenByParent.get(row.parentId) ?? [];
      siblings.push(row);
      childrenByParent.set(row.parentId, siblings);
    }
  }
  let reached = 0;
  const build = (
    row: ClientsMenuRow,
    seen: Set<string>,
    depth: number,
  ): AuthorizeMenuNode => {
    // dot-2610: chuỗi cha sâu bất thường (lệch spec) ném conflict
    // tường minh thay vì đệ quy tràn stack; menu thật sâu ~3-4 cấp.
    if (depth > MAX_MENU_DEPTH) {
      throw new ClientsDataConflictError(
        `Cây menu vượt trần chiều sâu ${MAX_MENU_DEPTH} cấp tại "${row.id}"`,
      );
    }
    reached += 1;
    const nextSeen = new Set(seen).add(row.id);
    const children = (childrenByParent.get(row.id) ?? []).filter((c) => !nextSeen.has(c.id));
    return {
      ...projectMenuRow(row),
      ChildNodes: children.map((c) => build(c, nextSeen, depth + 1)),
    };
  };
  const tree = roots.map((r) => build(r, new Set(), 1));
  return { tree, orphanCount: rows.length - reached };
}

/**
 * dataItems gốc: { Code loại: { Code mục: Name } }, trùng khóa
 * fail-closed. Object null-prototype (dot-2591 review98 A020):
 * Dictionary gốc giữ khóa "__proto__" như khóa thường, object JS
 * thường gán "__proto__" bị nuốt/đổi prototype và mất khỏi JSON.
 */
export function buildDataItems(groups: SysItemGroup[]): Record<string, Record<string, string>> {
  // dot-2610: trần loại/tổng mục (xem MAX_* trên) — preload gốc
  // nạp toàn bộ từ điển vào client nên payload không trần là rủi
  // ro thật khi upstream lệch spec.
  if (groups.length > MAX_DATA_ITEM_GROUPS) {
    throw new ClientsDataConflictError(
      `Từ điển vượt trần ${MAX_DATA_ITEM_GROUPS} loại (${groups.length})`,
    );
  }
  let totalItems = 0;
  const dataItems: Record<string, Record<string, string>> = Object.create(null);
  for (const group of groups) {
    totalItems += group.items.length;
    if (totalItems > MAX_DATA_ITEMS) {
      throw new ClientsDataConflictError(
        `Từ điển vượt trần ${MAX_DATA_ITEMS} mục`,
      );
    }
    // dot-2597: type trắng thành khóa '' lặng (schema catalog cho
    // type rỗng, chỉ code/name reqStr); type trailing-space thật
    // ('YB_DLBM ') giữ nguyên không trim như dot-2229.
    if (group.type.trim() === '') {
      throw new ClientsDataConflictError('Từ điển có loại mã trắng');
    }
    if (Object.prototype.hasOwnProperty.call(dataItems, group.type)) {
      throw new ClientsDataConflictError(`Từ điển trùng loại "${group.type}"`);
    }
    const items: Record<string, string> = Object.create(null);
    for (const item of group.items) {
      if (item.code.trim() === '') {
        throw new ClientsDataConflictError(
          `Từ điển loại "${group.type}" có mã mục trắng`,
        );
      }
      if (Object.prototype.hasOwnProperty.call(items, item.code)) {
        throw new ClientsDataConflictError(
          `Từ điển loại "${group.type}" trùng mã mục "${item.code}"`,
        );
      }
      items[item.code] = item.name;
    }
    dataItems[group.type] = items;
  }
  return dataItems;
}
