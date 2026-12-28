/**
 * pilot100-lib — logic cho harness pilot demo 100 vòng web-base-hosp
 * (dot-3034, kế thừa thiết kế slice10/dot-3030). Quét kiểm kê thật từ
 * mã (69 trang, 41 tuyến BFF, 271 action allowlist), registry kịch
 * bản theo persona/họ vòng, phân loại probe khách chưa đăng nhập và
 * cổng POST chỉ ZZFAKE. Không chứa mật khẩu, không tự đăng nhập:
 * vòng cần phiên nhận storageState do web-checker xuất sau đúng một
 * lần đăng nhập theo giao thức. Khóa bằng
 * tests/unit/dot3034-basehosp-pilot100-harness.test.ts.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export const SURFACE = {
  pages: 69,
  bffRoutes: 41,
  allowlistRead: 170,
  allowlistWrite: 101,
  allowlistTotal: 271,
  controllers: 53,
  matrixTotal: 538,
  matrixEffective: 461,
  knownMenuHrefs: 61,
};

export const PERSONAS = {
  P1: 'Quản trị bệnh viện',
  P2: 'Nhân viên danh mục/dược',
  P3: 'Nhân viên thanh toán/BHYT',
  P4: 'Nhân viên phục hồi chức năng',
  P5: 'Người dùng thường thiếu quyền ghi',
  P6: 'Khách chưa đăng nhập',
};

/** Phân bổ vòng theo họ bề mặt; mỗi vòng là một ca làm việc trọn vẹn. */
export const ROUND_BANDS = [
  { from: 1, to: 10, family: 'phien-khung', label: 'Phiên và khung', personas: ['P1', 'P5', 'P6'], prefixes: ['/', '/login', '/chon-co-so', '/doi-mat-khau', '/thong-bao', '/gioi-thieu', '/forbidden'] },
  { from: 11, to: 35, family: 'to-chuc-phan-quyen', label: 'Tổ chức và phân quyền', personas: ['P1', 'P5'], prefixes: ['/to-chuc'] },
  { from: 36, to: 60, family: 'du-lieu-co-ban-duoc', label: 'Dữ liệu cơ bản và dược', personas: ['P1', 'P2', 'P5'], prefixes: ['/du-lieu-co-ban'] },
  { from: 61, to: 80, family: 'thanh-toan-phuc-hoi', label: 'Thanh toán/BHYT, phục hồi, sản phẩm, từ điển', personas: ['P1', 'P3', 'P4', 'P5'], prefixes: ['/thanh-toan', '/phuc-hoi', '/san-pham', '/tu-dien'] },
  { from: 81, to: 90, family: 'he-thong-thong-bao', label: 'Hệ thống và thông báo', personas: ['P1', 'P2', 'P5'], prefixes: ['/he-thong', '/thong-bao'] },
  { from: 91, to: 100, family: 'hoi-quy-cheo', label: 'Hồi quy chéo và bền phiên', personas: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'], prefixes: ['/'] },
];

export const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

/** Trang công khai khách P6 được xem; còn lại phải đá về đăng nhập. */
export const PUBLIC_ROUTES = ['/login', '/gioi-thieu', '/forbidden'];

/** Tuyến BFF khách được gọi GET; còn lại phải chặn 401/403/chuyển hướng. */
export const PUBLIC_BFF = ['/api/health', '/api/connection-status', '/api/auth/session'];

export function bandForRound(round) {
  if (!Number.isInteger(round) || round < 1 || round > 100) return null;
  return ROUND_BANDS.find((b) => round >= b.from && round <= b.to) ?? null;
}

function walk(dir, name, out = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, name, out);
    else if (entry === name) out.push(path);
  }
  return out;
}

function routeOf(appDir, file, leaf) {
  const rel = relative(appDir, file).split(sep).join('/');
  const route = `/${rel.slice(0, -leaf.length)}`.replace(/\/$/, '');
  return route === '' ? '/' : route;
}

function actionsInSection(src, startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  if (start < 0) return [];
  const end = endMarker ? src.indexOf(endMarker, start) : src.length;
  const section = src.slice(start, end < 0 ? src.length : end);
  return [...section.matchAll(/'([A-Za-z][A-Za-z0-9]*(?:_[A-Za-z][A-Za-z0-9]*)+)'\s*:/g)].map((m) => m[1]);
}

/**
 * Kiểm kê thật từ mã tại appRoot: trang, tuyến BFF, action đọc/ghi
 * theo controller, href menu đã biết. Đây là mẫu số pilot; lệch so
 * với SURFACE là FAIL kiểm kê, không tự sửa số.
 */
export function scanInventory(appRoot) {
  const appDir = join(appRoot, 'src', 'app');
  const pages = walk(appDir, 'page.tsx').map((f) => routeOf(appDir, f, '/page.tsx')).sort();
  const bffRoutes = walk(appDir, 'route.ts').map((f) => routeOf(appDir, f, '/route.ts')).sort();
  const baseActions = readFileSync(join(appRoot, 'src', 'lib', 'base-actions.ts'), 'utf8');
  const readActions = actionsInSection(baseActions, 'BASE_READ_ACTIONS', 'BASE_WRITE_ACTIONS');
  const writeActions = actionsInSection(baseActions, 'BASE_WRITE_ACTIONS', '\n};');
  const controllers = {};
  for (const action of [...readActions, ...writeActions]) {
    const controller = action.split('_')[0];
    controllers[controller] = (controllers[controller] ?? 0) + 1;
  }
  const menuSrc = readFileSync(join(appRoot, 'src', 'lib', 'dynamic-menu.ts'), 'utf8');
  const menuStart = menuSrc.indexOf('export const KNOWN_NEXT_HREFS');
  const menuSection = menuSrc.slice(menuStart, menuSrc.indexOf('];', menuStart));
  const knownMenuHrefs = [...menuSection.matchAll(/'(\/[^']*)'/g)].map((m) => m[1]);
  const overlap = readActions.filter((a) => writeActions.includes(a));
  return {
    pages,
    bffRoutes,
    readActions,
    writeActions,
    controllers,
    knownMenuHrefs,
    counts: {
      pages: pages.length,
      bffRoutes: bffRoutes.length,
      allowlistRead: readActions.length,
      allowlistWrite: writeActions.length,
      allowlistTotal: readActions.length + writeActions.length,
      controllers: Object.keys(controllers).length,
      knownMenuHrefs: knownMenuHrefs.length,
      overlap: overlap.length,
    },
  };
}

/** So kiểm kê thật với mẫu số đã duyệt; trả danh sách lệch (rỗng = khớp). */
export function inventoryDiff(inventory) {
  const diffs = [];
  for (const key of ['pages', 'bffRoutes', 'allowlistRead', 'allowlistWrite', 'allowlistTotal', 'controllers', 'knownMenuHrefs']) {
    if (inventory.counts[key] !== SURFACE[key]) {
      diffs.push(`${key}: mã thật ${inventory.counts[key]} khác mẫu số ${SURFACE[key]}`);
    }
  }
  if (inventory.counts.overlap !== 0) diffs.push(`action đọc/ghi chồng nhau: ${inventory.counts.overlap}`);
  const pageSet = new Set(inventory.pages);
  for (const href of inventory.knownMenuHrefs) {
    if (!pageSet.has(href)) diffs.push(`href menu không có trang thật: ${href}`);
  }
  return diffs;
}

/** Trang tĩnh thuộc họ của vòng (trang động kiểm bằng mã ZZFAKE riêng). */
export function routesForBand(band, pages) {
  if (band.family === 'hoi-quy-cheo') return pages.filter((p) => !p.includes('['));
  return pages.filter(
    (p) => !p.includes('[') && band.prefixes.some((pre) => p === pre || p.startsWith(`${pre}/`)),
  );
}

/** Thay tham số động bằng mã ZZFAKE không tồn tại để probe an toàn. */
export function concretizeRoute(route) {
  return route.replace(/\[[^\]]+\]/g, 'ZZFAKE-PILOT-KHONG-TON-TAI');
}

/**
 * Phân loại một probe khách P6: trang trong phải chuyển hướng về
 * /login (hoặc SSO) và không trả 200 kèm dữ liệu; trang công khai
 * phải 200; 5xx luôn FAIL. HTTP 200 kèm thân lỗi cũng FAIL (thân
 * phản hồi do caller đọc và truyền vào bodyError).
 */
export function classifyGuestPage(route, status, location, bodyError = false) {
  if (status >= 500) return { pass: false, reason: `lỗi máy chủ ${status}` };
  if (bodyError) return { pass: false, reason: 'HTTP kèm thân lỗi' };
  if (PUBLIC_ROUTES.includes(route)) {
    return status === 200
      ? { pass: true, reason: 'trang công khai 200' }
      : { pass: false, reason: `trang công khai trả ${status}` };
  }
  if (status >= 300 && status < 400 && location && /login|sso/i.test(location)) {
    return { pass: true, reason: `chuyển hướng đăng nhập ${status}` };
  }
  if (status === 401 || status === 403) return { pass: true, reason: `chặn ${status}` };
  return { pass: false, reason: `khách nhận ${status} tại trang trong, nguy cơ lộ dữ liệu` };
}

/** Tuyến BFF bảo vệ phải chặn khách; tuyến công khai phải trả lời sạch. */
export function classifyGuestBff(route, status, bodyError = false) {
  if (status >= 500) return { pass: false, reason: `lỗi máy chủ ${status}` };
  if (PUBLIC_BFF.includes(route)) {
    return status === 200 && !bodyError
      ? { pass: true, reason: 'tuyến công khai 200 thân sạch' }
      : { pass: false, reason: `tuyến công khai trả ${status}${bodyError ? ' kèm thân lỗi' : ''}` };
  }
  if (status === 401 || status === 403 || (status >= 300 && status < 400)) {
    return { pass: true, reason: `chặn khách ${status}` };
  }
  return { pass: false, reason: `khách gọi được tuyến bảo vệ, nhận ${status}` };
}

/**
 * Cổng ghi fail-closed: chỉ POST/PUT/PATCH/DELETE mang dấu ZZFAKE
 * trong URL hoặc thân mới được đi; còn lại harness chặn và ghi FAIL.
 */
export function isAllowedWrite(method, url, bodyText = '') {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) return true;
  return /ZZFAKE/i.test(url) || /ZZFAKE/i.test(bodyText ?? '');
}

/** Tổng kết vòng từ danh sách kiểm tra {pass}; BLOCKED tách riêng. */
export function summarizeChecks(checks) {
  const pass = checks.filter((c) => c.pass).length;
  const fail = checks.length - pass;
  return { total: checks.length, pass, fail, conclusion: fail === 0 && checks.length > 0 ? 'PASS' : 'FAIL' };
}

/** Kế hoạch một vòng cho dry-run: bước người dùng thật + tiêu chí PASS. */
export function planRound(round) {
  const band = bandForRound(round);
  if (!band) return null;
  return {
    round,
    family: band.family,
    familyLabel: band.label,
    personas: band.personas.map((id) => ({ id, label: PERSONAS[id] })),
    steps: [
      'Orient: kiểm chứng phiên/menu/trang đích đúng nội dung mong đợi, không chỉ mã trạng thái',
      'Explore: thao tác đúng ca làm việc của persona trên desktop rồi mobile, thu console sau mỗi tương tác',
      'Âm tính: dữ liệu sai/thiếu quyền phải fail-closed, thật sự không hợp lệ trước khi bấm lưu',
      'Ghi ZZFAKE (nếu ca có ghi): tạo, sửa, xóa/khôi phục, đếm dòng trước/sau và dọn',
      'Kết thúc: chụp desktop+mobile, ghi tracker, kết luận PASS/FAIL/BLOCKED kèm bằng chứng',
    ],
    safety: {
      maxLogins: 1,
      writesOnlyZzfake: true,
      harnessHoldsPassword: false,
      reuseStorageState: true,
      viewports: VIEWPORTS,
    },
    passCriteria: [
      'Mọi bước đạt kết quả nghiệp vụ mong đợi, đọc thân phản hồi (HTTP 200 kèm thân lỗi là FAIL)',
      'Console không lỗi thuộc họ đang kiểm',
      'Desktop và mobile dùng được, control từ 44px, hộp thoại thao tác được',
      'POST chỉ ZZFAKE, đã đảo ngược/dọn và đếm dòng khớp',
      'Phiên không hết hạn sai thiết kế; tiếng Việt có dấu, không lộ mã trường thô',
    ],
    failRule:
      'Vòng FAIL phải sửa gốc rồi kiểm thử lại đúng kịch bản và ca kề cận; chỉ khi kiểm thử lại PASS mới tính vòng hoàn thành. BLOCKED không đếm vào 100.',
  };
}

export function parseArgs(argv) {
  const out = {
    round: 1,
    json: false,
    run: false,
    runGuest: false,
    inventory: false,
    storageState: null,
    baseUrl: 'http://127.0.0.1:3533',
    out: null,
    evidenceDir: null,
    buildId: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '--run') out.run = true;
    else if (a === '--run-guest') out.runGuest = true;
    else if (a === '--inventory') out.inventory = true;
    else if (a === '--round') out.round = Number(argv[++i]);
    else if (a === '--storage-state') out.storageState = argv[++i] ?? null;
    else if (a === '--base-url') out.baseUrl = argv[++i] ?? out.baseUrl;
    else if (a === '--out') out.out = argv[++i] ?? null;
    else if (a === '--evidence-dir') out.evidenceDir = argv[++i] ?? null;
    else if (a === '--build-id') out.buildId = argv[++i] ?? null;
    else if (a === '--help' || a === '-h') out.help = true;
    else out.unknown = a;
  }
  return out;
}

/** Kiểm tra tham số: dry-run luôn hợp lệ; vòng có phiên bắt buộc storageState. */
export function validateArgs(args) {
  if (args.unknown) return `tham số không rõ: ${args.unknown}`;
  if (!bandForRound(args.round)) return `vòng phải là số nguyên 1..100, nhận: ${args.round}`;
  if (args.run && args.runGuest) return 'chỉ chọn một trong --run và --run-guest';
  if (args.run && !args.storageState) {
    return 'vòng có phiên bắt buộc --storage-state (harness không tự đăng nhập)';
  }
  return null;
}
