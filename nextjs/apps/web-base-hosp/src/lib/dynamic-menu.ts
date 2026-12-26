import { resolveLegacyRedirect } from './legacy-route-redirects';

/**
 * dot-2768 review139 slice5 (X-03/A020) — menu động theo quyền
 * Sys_Module qua BFF `GET /api/menu` (authorizeMenu cây ChildNodes,
 * lib/clients-data + route dot-2516/2540), theo quyết định Việt Nam
 * nhóm 3/4 mục 5 (docs/decisions-vn-group34.md): người dùng chỉ thấy
 * menu được cấp (least-privilege hiển thị); API menu lỗi thì fallback
 * tập tối thiểu (trang chủ / thông báo lỗi / đăng xuất ở Shell),
 * tuyệt đối không fallback thành full menu tĩnh 61 mục. Menu ẩn
 * không thay gate action X-07.
 *
 * Senior tự approve (Planning/Review, quy trình 6 bước; mẫu admin
 * console healthcare Epic/Cerner/Oracle Health: nav theo vai trò,
 * nhóm theo luồng quản trị, trạng thái lỗi tường minh thay vì hiện
 * thừa quyền):
 * - Map `urlAddress` Sys_Module (URL MVC gốc) sang route Next chỉ
 *   qua bảng legacy đã chứng minh (lib/legacy-route-redirects,
 *   fail-closed) hoặc href Next đã biết (KNOWN_NEXT_HREFS 61 href
 *   khóa bằng test page-thật dot-2770). External/javascript/route lạ
 *   bị loại + đếm unmappedCount, không render link chết/lộ cấu trúc.
 * - Nhóm không đích và không con hiển thị được thì bị tỉa; trùng
 *   đích trong cùng nhóm (Index/Form cùng trang Next) hiện một mục.
 * - root: gốc authorizeMenu=null nhưng BFF vẫn trả `data` phẳng đã
 *   cấp theo IsRoot (GetMenuList) — dựng cây từ data đó; null mà
 *   không có data thì fallback tối thiểu, không suy ra full menu.
 * - Menu rỗng (chưa được cấp) khác lỗi API: kind='empty' + tối
 *   thiểu + thông báo riêng, để web-check phân biệt 2 trạng thái.
 * - Thuần dữ liệu + fetch tiêm được: client-safe, test không cần
 *   login/DB/ghi. dot-2770: DynamicMenuNav đã nối vào Shell
 *   (chỉ phần nav), fallback tĩnh tối thiểu khi lỗi/rỗng.
 * - dot-2790 review143: authorized luôn ghim Trang chủ + Thông báo
 *   đầu nav qua pinnedNavItems (tầng hiển thị), cây gốc không đổi.
 * - dot-2797 review144: activeMenuItem giữ ngữ cảnh mục cha ở trang
 *   chi tiết lồng dưới mục menu (đúng 1 aria-current); href Next đã
 *   biết có "/" cuối được chuẩn hóa thay vì loại khỏi menu cấp.
 * - dot-2803 review145: payload phải khớp danh tính phiên đang hiển
 *   thị (BFF echo userCode, lệch/thiếu -> fallback tối thiểu, menu
 *   tài khoản khác không hiện dưới Shell này khi cookie đổi giữa
 *   chừng); trùng id node ở cây/data phẳng -> fallback fail-closed
 *   thay vì key trùng/ghi đè lặng.
 * - dot-2809 review146: expectedUserCode rỗng/trắng không tắt kiểm
 *   danh tính (Shell mất danh tính -> fallback, không hiện menu của
 *   cookie hiện tại); bfcache khôi phục menu cũ được DynamicMenuNav
 *   reset + refetch ở pageshow persisted.
 * - dot-2820 review148: mục được cấp nhưng không hiển thị được
 *   (unmappedCount urlAddress không có đích Next + orphanCount BFF
 *   thiếu nhóm cha) không còn bị nuốt lặng — authorized kèm cảnh
 *   báo đếm mục ẩn, cây toàn ẩn là empty "đã cấp nhưng chưa hiển
 *   thị" phân biệt chưa cấp/0-role; seed fake B đổi lá thật
 *   /ItemsData/Index (docs/menu-matrix.md §13).
 * - dot-2815 review147: user thường 0-role được BFF trả menu rỗng
 *   trung thực 200 (trước là 502 upstream do GetMenuList FAIL khi
 *   RoleIdList rỗng) -> empty tối thiểu + thông báo chưa cấp, khác
 *   fallback lỗi; root authorizeMenu=null + data=[] cũng là empty
 *   thật, data thiếu/hỏng vẫn fallback. 502 còn lại (root/admin
 *   0-role, upstream hỏng) -> fallback tối thiểu + alert, không lộ
 *   menu cũ/chéo user.
 */

export interface DynamicMenuItem {
  id: string;
  label: string;
  /** Route Next đã chứng minh, null = nhãn nhóm không bấm được. */
  href: string | null;
  children: DynamicMenuItem[];
}

export type DynamicMenuKind = 'authorized' | 'empty' | 'fallback';

export interface DynamicMenuState {
  kind: DynamicMenuKind;
  items: DynamicMenuItem[];
  /** Node được cấp nhưng urlAddress không map được (đã loại). */
  unmappedCount: number;
  /** Node được cấp nhưng thiếu nhóm cha (orphan, BFF đếm dot-2516). */
  orphanCount: number;
  /**
   * Thông báo hiển thị cho empty/fallback; authorized chỉ có khi
   * một phần mục cấp bị ẩn (unmapped/orphan, dot-2820), còn lại null.
   */
  message: string | null;
}

/**
 * Href Next có page thật trong portal (khóa bằng test dot-2770:
 * 61 href duy nhất, mỗi href có page.tsx tương ứng trong src/app).
 * Chỉ để nhận diện urlAddress đã ở dạng Next; không phải menu hiển
 * thị: hiển thị luôn theo cây được cấp, không theo danh sách này.
 */
export const KNOWN_NEXT_HREFS: readonly string[] = [
  '/',
  '/gioi-thieu',
  '/chon-co-so',
  '/thong-bao',
  '/to-chuc',
  '/to-chuc/khoa-phong',
  '/to-chuc/nhan-vien',
  '/to-chuc/chuc-vu',
  '/to-chuc/vai-tro',
  '/to-chuc/phan-quyen',
  '/to-chuc/nguoi-dung',
  '/to-chuc/menu',
  '/to-chuc/nut-chuc-nang',
  '/to-chuc/ung-dung',
  '/to-chuc/to-hop',
  '/to-chuc/du-an',
  '/tu-dien',
  '/tu-dien/loai-tu-dien',
  '/du-lieu-co-ban/dan-toc',
  '/du-lieu-co-ban/quoc-tich',
  '/du-lieu-co-ban/chan-doan',
  '/du-lieu-co-ban/chung-hau-dong-y',
  '/du-lieu-co-ban/cach-dung-thuoc',
  '/du-lieu-co-ban/dang-bao-che',
  '/du-lieu-co-ban/don-vi-thuoc',
  '/du-lieu-co-ban/phan-loai-thuoc',
  '/du-lieu-co-ban/phuong-thuc-nhap-xuat',
  '/du-lieu-co-ban/thuoc',
  '/du-lieu-co-ban/danh-muc-thuoc',
  '/du-lieu-co-ban/danh-muc-thu-phi',
  '/du-lieu-co-ban/vat-tu',
  '/du-lieu-co-ban/nha-cung-cap-thuoc',
  '/du-lieu-co-ban/khoa-duoc',
  '/du-lieu-co-ban/cua-so-phat-thuoc',
  '/du-lieu-co-ban/loai-khang-sinh',
  '/du-lieu-co-ban/don-thuoc-dien-tu',
  '/thanh-toan/phan-loai-phi',
  '/thanh-toan/danh-muc-phan-loai-phi',
  '/thanh-toan/hang-muc-phi',
  '/thanh-toan/quan-he-phan-loai-phi',
  '/thanh-toan/tan-suat-y-lenh',
  '/thanh-toan/phan-loai-bao-hiem-nong-nghiep',
  '/thanh-toan/phan-loai-phi-benh-an',
  '/thanh-toan/uy-quyen-thuoc',
  '/thanh-toan/quan-he-uy-quyen-thuoc',
  '/thanh-toan/khu-phong',
  '/thanh-toan/phong-benh',
  '/thanh-toan/giuong-benh',
  '/thanh-toan/du-lieu-bao-hiem-y-te',
  '/thanh-toan/co-so-bao-hiem-y-te',
  '/phuc-hoi/phan-loai-phi',
  '/phuc-hoi/hang-muc-phi',
  '/phuc-hoi/doi-chieu-hang-muc',
  '/san-pham/loai-san-pham',
  '/san-pham/don-vi-san-pham',
  '/san-pham/phuong-thuc-nhap-xuat',
  '/he-thong/cau-hinh-toan-cuc',
  '/he-thong/dang-ky-truy-cap',
  '/he-thong/bao-cao',
  '/he-thong/thu-vien-chung',
  '/he-thong/tu-van',
];

const KNOWN = new Set(KNOWN_NEXT_HREFS);

/** Tập tối thiểu khi lỗi/chưa cấp quyền — đăng xuất do Shell giữ. */
export const FALLBACK_MENU_ITEMS: readonly DynamicMenuItem[] = [
  { id: 'fallback-home', label: 'Trang chủ', href: '/', children: [] },
  {
    id: 'fallback-notice',
    label: 'Thông báo hệ thống',
    href: '/thong-bao',
    children: [],
  },
];

/**
 * dot-2790 review143 slice1 (X-03/A020, residual r142): mục ghim
 * đầu nav khi menu động OK — cây Sys_Module được cấp thường không
 * chứa trang chủ/thông báo nên nav authorized thiếu đường về '/'.
 * Mẫu admin console healthcare: mục ghim luôn hiện đầu nav, menu
 * theo quyền nằm dưới; cùng nhãn/đích với tập tối thiểu fallback
 * để 2 trạng thái nhất quán, id riêng để phân biệt khi render.
 */
export const PINNED_MENU_ITEMS: readonly DynamicMenuItem[] = [
  { id: 'pinned-home', label: 'Trang chủ', href: '/', children: [] },
  {
    id: 'pinned-notice',
    label: 'Thông báo hệ thống',
    href: '/thong-bao',
    children: [],
  },
];

const PINNED_HREFS = new Set(PINNED_MENU_ITEMS.map((i) => i.href));

/** Bỏ link ghim khỏi cây được cấp (tránh trùng), giữ con của nút đó. */
function stripPinnedHrefs(items: DynamicMenuItem[]): DynamicMenuItem[] {
  const out: DynamicMenuItem[] = [];
  for (const item of items) {
    const children = stripPinnedHrefs(item.children);
    if (item.href !== null && PINNED_HREFS.has(item.href)) {
      // Lá trùng đích ghim: bỏ; có con thì giữ nhãn nhóm không bấm.
      if (children.length > 0) out.push({ ...item, href: null, children });
      continue;
    }
    if (item.href === null && children.length === 0) continue;
    out.push({ ...item, children });
  }
  return out;
}

/**
 * Danh sách nav để render: authorized -> Trang chủ + Thông báo ghim
 * đầu + cây được cấp đã khử trùng 2 đích đó; fallback/empty (kể cả
 * đang tải) giữ nguyên tập tối thiểu dot-2784, không ghim thêm.
 * Không sửa state/cây gốc — buildDynamicMenu vẫn thuần theo quyền.
 */
export function pinnedNavItems(state: DynamicMenuState): DynamicMenuItem[] {
  if (state.kind !== 'authorized') return state.items;
  return [
    ...PINNED_MENU_ITEMS.map((i) => ({ ...i, children: [] })),
    ...stripPinnedHrefs(state.items),
  ];
}

/**
 * dot-2797 review144 slice2 (X-03/A020, residual sau dot-2790):
 * node nav đang active cho pathname hiện tại. So khớp tuyệt đối cũ
 * (pathname === href) làm trang chi tiết lồng dưới mục menu (vd
 * /to-chuc/nguoi-dung/[account]) mất highlight + aria-current, còn
 * cha/con trùng đích lại cùng aria-current="page". Mẫu admin
 * console healthcare: chọn href khớp DÀI NHẤT theo biên segment
 * (đúng tuyệt đối hoặc tiền tố + '/'), Trang chủ '/' chỉ khớp đúng
 * '/' (không nuốt mọi trang), hòa độ dài lấy node đầu theo thứ tự
 * cây. Trả chính node trong cây để component so tham chiếu — đúng
 * 1 mục current kể cả khi trùng id/href. Thuần, không sửa cây.
 */
export function activeMenuItem(
  items: DynamicMenuItem[],
  pathname: string | null,
): DynamicMenuItem | null {
  if (!pathname || !pathname.startsWith('/') || pathname.startsWith('//')) {
    return null;
  }
  const path =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;
  let best: DynamicMenuItem | null = null;
  const visit = (nodes: DynamicMenuItem[]): void => {
    for (const node of nodes) {
      const href = node.href;
      if (
        href !== null &&
        (href === path || (href !== '/' && path.startsWith(`${href}/`))) &&
        (best === null || href.length > (best.href?.length ?? 0))
      ) {
        best = node;
      }
      visit(node.children);
    }
  };
  visit(items);
  return best;
}

export const MENU_FALLBACK_MESSAGE =
  'Không tải được menu theo quyền. Đang hiển thị menu tối thiểu — vui lòng thử lại hoặc liên hệ quản trị.';
export const MENU_EMPTY_MESSAGE =
  'Tài khoản chưa được cấp menu chức năng nào. Đang hiển thị menu tối thiểu — liên hệ quản trị để được cấp quyền.';

const MAX_NODES = 5000;
const MAX_DEPTH = 64;

function fallbackState(): DynamicMenuState {
  return {
    kind: 'fallback',
    items: FALLBACK_MENU_ITEMS.map((i) => ({ ...i, children: [] })),
    unmappedCount: 0,
    orphanCount: 0,
    message: MENU_FALLBACK_MESSAGE,
  };
}

/**
 * dot-2820 review148 (X-03/A020): mục ĐÃ cấp nhưng ẩn (unmapped
 * không đích Next / orphan thiếu nhóm cha) phải nói rõ — trước đây
 * authorized một phần trông trọn vẹn (message null, count không
 * ai hiện) và cây toàn ẩn báo "chưa được cấp menu nào" sai sự
 * thật. Ẩn vì thiếu cấu hình/đích khác ẩn vì thiếu quyền: người
 * dùng/admin cần biết để sửa Sys_Module/grant cha, không xin cấp
 * lại quyền đã có. Đếm gộp 2 nguồn (disjoint: unmapped nằm trong
 * cây, orphan đã bị BFF tỉa khỏi cây).
 */
export function menuHiddenMessage(hiddenCount: number, empty: boolean): string {
  return empty
    ? `Tài khoản đã được cấp ${hiddenCount} mục menu nhưng chưa hiển thị được (thiếu nhóm cha hoặc chưa có trang Next tương ứng). Đang hiển thị menu tối thiểu — liên hệ quản trị để kiểm tra cấu hình menu.`
    : `Có ${hiddenCount} mục menu được cấp chưa hiển thị được (thiếu nhóm cha hoặc chưa có trang Next tương ứng) — liên hệ quản trị để kiểm tra cấu hình menu. Các mục còn lại vẫn theo đúng quyền.`;
}

function emptyState(unmappedCount = 0, orphanCount = 0): DynamicMenuState {
  const hidden = unmappedCount + orphanCount;
  return {
    kind: 'empty',
    items: FALLBACK_MENU_ITEMS.map((i) => ({ ...i, children: [] })),
    unmappedCount,
    orphanCount,
    message: hidden > 0 ? menuHiddenMessage(hidden, true) : MENU_EMPTY_MESSAGE,
  };
}

/** orphanCount BFF: số nguyên 0..MAX_NODES, lệch spec -> hỏng payload. */
function isValidOrphanCount(v: unknown): v is number {
  return (
    typeof v === 'number' &&
    Number.isInteger(v) &&
    v >= 0 &&
    v <= MAX_NODES
  );
}

/**
 * Map urlAddress Sys_Module -> route Next, fail-closed:
 * URL MVC gốc qua bảng legacy đã chứng minh; href Next đã biết giữ
 * nguyên; còn lại (external, scheme lạ, //, backslash, /login,
 * route không có page) trả null để caller loại + đếm.
 */
export function resolveMenuHref(urlAddress: unknown): string | null {
  if (typeof urlAddress !== 'string') return null;
  const raw = urlAddress.trim();
  if (!raw) return null;
  // Bỏ query/fragment như redirect legacy (không mang tham số lạ).
  const path = raw.split(/[?#]/)[0];
  if (!path.startsWith('/') || path.startsWith('//')) return null;
  if (/[\s\\%]/.test(path)) return null;
  // dot-2797: 1 dấu '/' cuối do quản trị nhập (vd
  // '/to-chuc/nguoi-dung/') là cùng đích Next đã biết — legacy MVC
  // '/' cuối đã được resolver chuẩn hóa từ trước, href Next thì bị
  // loại + đếm unmapped làm mục đã cấp biến mất. Chỉ bỏ đúng 1 dấu
  // '/' cuối rồi vẫn phải khớp KNOWN, route lạ vẫn fail-closed.
  const normalized =
    path.length > 1 && path.endsWith('/') && !path.endsWith('//')
      ? path.slice(0, -1)
      : path;
  if (KNOWN.has(normalized)) return normalized;
  const legacy = resolveLegacyRedirect(path, 'GET');
  if (legacy && KNOWN.has(legacy)) return legacy;
  return null;
}

interface RawNode {
  id: string;
  name: string;
  urlAddress: unknown;
  children: RawNode[];
}

function parseNode(
  value: unknown,
  depth: number,
  counter: { n: number; ids: Set<string> },
): RawNode | null {
  if (depth > MAX_DEPTH) return null;
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== 'string' || v.id.trim() === '') return null;
  if (typeof v.name !== 'string' || v.name.trim() === '') return null;
  counter.n += 1;
  if (counter.n > MAX_NODES) return null;
  // dot-2803: trùng id (key React/active mơ hồ) -> hỏng toàn payload.
  if (counter.ids.has(v.id)) return null;
  counter.ids.add(v.id);
  const rawChildren = v.ChildNodes ?? [];
  if (!Array.isArray(rawChildren)) return null;
  const children: RawNode[] = [];
  for (const child of rawChildren) {
    const parsed = parseNode(child, depth + 1, counter);
    if (!parsed) return null;
    children.push(parsed);
  }
  return { id: v.id, name: v.name, urlAddress: v.urlAddress ?? null, children };
}

function toItems(
  nodes: RawNode[],
  state: { unmappedCount: number },
): DynamicMenuItem[] {
  const items: DynamicMenuItem[] = [];
  const seenHrefs = new Set<string>();
  for (const node of nodes) {
    const href = resolveMenuHref(node.urlAddress);
    const children = toItems(node.children, state);
    const hasUrl =
      typeof node.urlAddress === 'string' && node.urlAddress.trim() !== '';
    if (hasUrl && !href) state.unmappedCount += 1;
    // Lá không map được / nhóm rỗng sau tỉa: không hiển thị.
    if (!href && children.length === 0) continue;
    // Trùng đích cùng cấp (Index/Form): giữ mục đầu theo thứ tự px.
    if (href && children.length === 0) {
      if (seenHrefs.has(href)) continue;
      seenHrefs.add(href);
    }
    items.push({ id: node.id, label: node.name, href, children });
  }
  return items;
}

/**
 * Dựng trạng thái menu từ cây authorizeMenu (unknown JSON từ BFF).
 * Payload hỏng -> fallback tối thiểu; cây rỗng -> empty tối thiểu;
 * cây có node nhưng không node nào map được -> empty (đã cấp nhưng
 * chưa có đích Next chứng minh, không bịa link).
 */
export function buildDynamicMenu(
  authorizeMenu: unknown,
  orphanCount = 0,
): DynamicMenuState {
  if (!isValidOrphanCount(orphanCount)) return fallbackState();
  if (!Array.isArray(authorizeMenu)) return fallbackState();
  if (authorizeMenu.length === 0) return emptyState(0, orphanCount);
  const counter = { n: 0, ids: new Set<string>() };
  const roots: RawNode[] = [];
  for (const value of authorizeMenu) {
    const parsed = parseNode(value, 1, counter);
    if (!parsed) return fallbackState();
    roots.push(parsed);
  }
  const state = { unmappedCount: 0 };
  const items = toItems(roots, state);
  if (items.length === 0) return emptyState(state.unmappedCount, orphanCount);
  const hidden = state.unmappedCount + orphanCount;
  return {
    kind: 'authorized',
    items,
    unmappedCount: state.unmappedCount,
    orphanCount,
    message: hidden > 0 ? menuHiddenMessage(hidden, false) : null,
  };
}

/**
 * Cây từ data phẳng (root authorizeMenu=null): parentId -> ChildNodes.
 * dot-2820: đếm orphan (cha thiếu/rỗng/hỏng kiểu, tự cha, vòng cha)
 * như buildAuthorizeMenu BFF thay vì loại lặng — caller hiện cảnh
 * báo/empty-ẩn tường minh. Dòng hỏng danh tính -> null (fallback).
 */
function treeFromFlatRows(
  data: unknown,
): { tree: unknown[]; orphanCount: number } | null {
  if (!Array.isArray(data) || data.length === 0) return null;
  if (data.length > MAX_NODES) return null;
  const byId = new Map<string, Record<string, unknown>>();
  for (const row of data) {
    if (!row || typeof row !== 'object') return null;
    const r = row as Record<string, unknown>;
    if (typeof r.id !== 'string' || typeof r.name !== 'string') return null;
    // dot-2803: trùng id không ghi đè lặng (nhãn/đích node sau thắng).
    if (byId.has(r.id)) return null;
    byId.set(r.id, { ...r, ChildNodes: [] });
  }
  const roots: Record<string, unknown>[] = [];
  for (const node of byId.values()) {
    const parentId = node.parentId;
    if (typeof parentId === 'string' && byId.has(parentId)) {
      (byId.get(parentId)?.ChildNodes as unknown[]).push(node);
    } else if (parentId == null) {
      roots.push(node);
    }
    // Orphan: loại như buildAuthorizeMenu gốc (không chạm được gốc),
    // đếm ở dưới thay vì nuốt lặng (dot-2820).
  }
  // Duyệt lặp, không đệ quy: chuỗi cha phẳng sâu bất thường phải
  // về fallback ở trần MAX_DEPTH của parseNode, không tràn stack
  // tại bước đếm orphan này.
  const reached = new Set<string>();
  const stack: Record<string, unknown>[] = [...roots];
  while (stack.length > 0) {
    const node = stack.pop() as Record<string, unknown>;
    const id = node.id as string;
    if (reached.has(id)) continue;
    reached.add(id);
    stack.push(...(node.ChildNodes as Record<string, unknown>[]));
  }
  return { tree: roots, orphanCount: byId.size - reached.size };
}

/**
 * Parse body JSON của GET /api/menu thành trạng thái hiển thị.
 * dot-2803: payload phải echo đúng userCode phiên đang hiển thị —
 * cookie đổi giữa chừng (tab khác đăng nhập tài khoản khác) làm BFF
 * trả menu người khác thì loại về fallback tối thiểu, không hiện
 * menu không thuộc phiên. Thiếu echo cũng loại: không đoán danh
 * tính. dot-2809: caller đã truyền expected (DynamicMenuNav luôn
 * truyền userCode Shell) mà rỗng/trắng cũng loại — danh tính rỗng
 * từng tắt kiểm tra và hiện menu của bất kỳ cookie nào đang giữ.
 * Chỉ caller thuần dữ liệu không truyền expected mới bỏ qua echo.
 */
export function parseMenuResponse(
  body: unknown,
  expectedUserCode?: string,
): DynamicMenuState {
  if (!body || typeof body !== 'object') return fallbackState();
  const b = body as Record<string, unknown>;
  if (b.ok !== true) return fallbackState();
  if (
    expectedUserCode !== undefined &&
    (expectedUserCode.trim() === '' || b.userCode !== expectedUserCode)
  ) {
    return fallbackState();
  }
  // dot-2820: orphanCount BFF (dot-2516) nay được tiêu thụ để cảnh
  // báo mục cấp bị ẩn; vắng mặt = 0 (caller thuần dữ liệu cũ), có
  // mặt mà hỏng kiểu/trần -> fallback fail-closed như identity echo.
  const orphanCount = b.orphanCount === undefined ? 0 : b.orphanCount;
  if (!isValidOrphanCount(orphanCount)) return fallbackState();
  if (b.authorizeMenu === null) {
    // Root như gốc .NET: chỉ dựng từ data đã cấp, thiếu -> fallback.
    // dot-2815: data=[] tường minh là rỗng thật (SUCCESS null->[]
    // dot-2188), không phải lỗi tải — empty tối thiểu; data
    // thiếu/hỏng vẫn fallback, không đoán rỗng.
    if (Array.isArray(b.data) && b.data.length === 0) {
      return emptyState(0, orphanCount);
    }
    const flat = treeFromFlatRows(b.data);
    // Orphan root tự đếm từ data phẳng (cùng dữ liệu BFF đếm) nên
    // không cộng orphanCount payload, tránh đếm đôi.
    return flat ? buildDynamicMenu(flat.tree, flat.orphanCount) : fallbackState();
  }
  return buildDynamicMenu(b.authorizeMenu, orphanCount);
}

/**
 * dot-2784 review142 slice3: trần chờ /api/menu. Bị chặn kiểu treo
 * (proxy/firewall không trả lời) mà không timeout thì nav kẹt trạng
 * thái tải vô hạn; quá trần -> fallback tối thiểu tường minh.
 */
export const MENU_FETCH_TIMEOUT_MS = 8000;

/**
 * Lấy menu động từ BFF. Mọi lỗi (mạng, HTTP != 200, JSON hỏng,
 * timeout, redirect) đều về fallback tối thiểu — không throw ra
 * Shell, không full menu. `cache: 'no-store'` + `redirect: 'error'`:
 * không dùng menu cache của phiên/tài khoản trước khi /api/menu bị
 * chặn, không theo redirect sang trang login rồi parse HTML.
 */
export async function fetchDynamicMenu(
  fetchFn: typeof fetch = fetch,
  options?: { timeoutMs?: number; expectedUserCode?: string },
): Promise<DynamicMenuState> {
  const timeoutMs = options?.timeoutMs ?? MENU_FETCH_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn('/api/menu', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal,
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return fallbackState();
    return parseMenuResponse(await res.json(), options?.expectedUserCode);
  } catch {
    return fallbackState();
  } finally {
    clearTimeout(timer);
  }
}
