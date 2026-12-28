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
 * Kịch bản phân biệt từng vòng 1-20 (pilot thật 2026-12-29): mỗi vòng
 * một ca làm việc riêng theo persona/họ của tracker, không lặp cùng
 * một lượt quét họ cho mọi vòng. Vòng 21-100 bổ sung registry khi tới
 * lượt; thiếu kịch bản thì harness dùng routesForBand và ghi rõ.
 */
export const ROUND_SCENARIOS = {
  1: { persona: 'P6', title: 'Khách chưa đăng nhập: mọi trang/BFF bảo vệ phải chặn', routes: [], mode: 'guest' },
  2: { persona: 'P1', title: 'Đăng nhập SSO một lần, nhận phiên portal, trang chủ và menu', routes: ['/'] },
  3: { persona: 'P1', title: 'Chọn cơ sở: danh sách cơ sở và trạng thái cơ sở hiện tại', routes: ['/chon-co-so'] },
  4: { persona: 'P1', title: 'Menu theo vai trò: điều hướng desktop/di động tới họ tổ chức', routes: ['/', '/to-chuc'] },
  5: { persona: 'P1', title: 'Trang chủ tổng quan: thẻ chức năng, liên kết và bố cục', routes: ['/'] },
  6: { persona: 'P1', title: 'Thông báo: danh sách và kiểm tra biểu mẫu gửi không hợp lệ', routes: ['/thong-bao'] },
  7: { persona: 'P1', title: 'Đổi mật khẩu: dữ liệu không hợp lệ bị chặn trước khi lưu', routes: ['/doi-mat-khau'] },
  8: { persona: 'P1', title: 'Phiên trượt: phiên/menu còn sống sau thao tác lại', routes: ['/', '/thong-bao'] },
  9: { persona: 'P6', title: 'Liên kết sâu và chuyển hướng cũ không lộ dữ liệu/token', routes: [], mode: 'guest' },
  10: { persona: 'P1', title: 'Giới thiệu, cấm truy cập, trang không tồn tại và nút đăng xuất', routes: ['/gioi-thieu', '/forbidden'] },
  11: { persona: 'P1', title: 'Tổ chức: tìm kiếm, danh sách và chi tiết cơ sở', routes: ['/to-chuc'] },
  12: { persona: 'P1', title: 'Khoa/phòng: tìm kiếm và cây/danh sách khoa phòng', routes: ['/to-chuc/khoa-phong'] },
  13: { persona: 'P1', title: 'Nhân viên: tìm kiếm và chi tiết nhân viên', routes: ['/to-chuc/nhan-vien'] },
  14: { persona: 'P1', title: 'Người dùng: tìm kiếm và chi tiết tài khoản', routes: ['/to-chuc/nguoi-dung'] },
  15: { persona: 'P1', title: 'Vai trò: tạo/sửa/xóa vai trò ZZFAKE đảo ngược', routes: ['/to-chuc/vai-tro'] },
  16: { persona: 'P1', title: 'Phân quyền: cây quyền của vai trò, không lưu thay đổi thật', routes: ['/to-chuc/phan-quyen'] },
  17: { persona: 'P1', title: 'Menu hệ thống: cây menu và chi tiết mục menu', routes: ['/to-chuc/menu'] },
  18: { persona: 'P1', title: 'Ứng dụng: danh sách ứng dụng và ủy quyền cơ sở', routes: ['/to-chuc/ung-dung'] },
  19: { persona: 'P1', title: 'Chức vụ ZZFAKE và tổ hợp: danh mục tổ chức phụ trợ', routes: ['/to-chuc/chuc-vu', '/to-chuc/to-hop'] },
  20: { persona: 'P1', title: 'Dự án/gói mẫu và nút chức năng; ca thiếu quyền P5 tách BLOCKED', routes: ['/to-chuc/du-an', '/to-chuc/nut-chuc-nang'] },
};

export function scenarioForRound(round) {
  return ROUND_SCENARIOS[round] ?? null;
}

/**
 * Cổng ghi fail-closed: POST đọc thuộc allowlist đọc (170 action,
 * vd Duty_GetGridJson qua /api/base) và negotiate thông báo không ghi
 * DB nên được đi; mọi ghi thật chỉ được đi khi mang dấu ZZFAKE trong
 * URL hoặc thân. Thiếu danh sách đọc thì giữ hành vi cũ chặt nhất.
 * Sửa 2026-12-29: bản đầu chặn cả POST đọc, làm vòng có phiên FAIL
 * giả vì lưới danh mục không tải được dữ liệu.
 */
export function isAllowedWrite(method, url, bodyText = '', readActions = null) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) return true;
  if (/ZZFAKE/i.test(url) || /ZZFAKE/i.test(bodyText ?? '')) return true;
  let pathname = '';
  try { pathname = new URL(url).pathname; } catch { pathname = String(url); }
  if (pathname === '/api/thong-bao') return true; // negotiate SignalR, không ghi DB
  if (readActions && pathname === '/api/base') {
    try {
      const action = JSON.parse(bodyText ?? '{}')?.action;
      if (action && readActions.includes(action)) return true;
    } catch { /* thân không phải JSON: chặn */ }
  }
  return false;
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
  const scenario = scenarioForRound(round);
  return {
    round,
    family: band.family,
    familyLabel: band.label,
    scenario,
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
    matrix: false,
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
    else if (a === '--matrix') out.matrix = true;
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

/**
 * Ma trận phân bổ pilot 100 vòng (dot-3045, slice3): phân bổ xác định
 * (deterministic) toàn bộ bề mặt thật — 69 trang, 41 tuyến BFF, 271
 * action allowlist của 53 controller — vào vòng 1–90 (phủ chính, mỗi
 * mục đúng một vòng) và vòng 91–100 hồi quy chéo chạm lại toàn bộ.
 * Controller chưa khai họ hoặc mục chưa phân bổ là lỗi fail-closed
 * trong coverageReport, không tự bỏ qua. Không đăng nhập, không mạng,
 * không POST: đây là kế hoạch chạy, vòng thật do web-checker thực thi.
 */
export const CONTROLLER_FAMILY = {
  // Tổ chức và phân quyền (11)
  Application: 'to-chuc-phan-quyen', Department: 'to-chuc-phan-quyen',
  Duty: 'to-chuc-phan-quyen', Module: 'to-chuc-phan-quyen',
  ModuleButton: 'to-chuc-phan-quyen', Organize: 'to-chuc-phan-quyen',
  Project: 'to-chuc-phan-quyen', Role: 'to-chuc-phan-quyen',
  RoleAuthorize: 'to-chuc-phan-quyen', Staff: 'to-chuc-phan-quyen',
  User: 'to-chuc-phan-quyen',
  // Dữ liệu cơ bản và dược (18)
  AntibioticType: 'du-lieu-co-ban-duoc', Combination: 'du-lieu-co-ban-duoc',
  ItemsData: 'du-lieu-co-ban-duoc', ItemsType: 'du-lieu-co-ban-duoc',
  MedicineSupplier: 'du-lieu-co-ban-duoc', PharmacyDepartment: 'du-lieu-co-ban-duoc',
  PharmacyWindow: 'du-lieu-co-ban-duoc', SysDiagnosis: 'du-lieu-co-ban-duoc',
  SysMedicine: 'du-lieu-co-ban-duoc', SysMedicineClassification: 'du-lieu-co-ban-duoc',
  SysMedicineElectronicPrescription: 'du-lieu-co-ban-duoc',
  SysMedicineFormulation: 'du-lieu-co-ban-duoc',
  SysMedicineStorageIOMode: 'du-lieu-co-ban-duoc', SysMedicineUnit: 'du-lieu-co-ban-duoc',
  SysMedicineUsage: 'du-lieu-co-ban-duoc', SysNation: 'du-lieu-co-ban-duoc',
  SysNationality: 'du-lieu-co-ban-duoc', SysTCMSyndrome: 'du-lieu-co-ban-duoc',
  // Thanh toán/BHYT, phục hồi, sản phẩm, từ điển (19)
  ChargeCategory: 'thanh-toan-phuc-hoi', GzybBaseInfo: 'thanh-toan-phuc-hoi',
  ProductCrkfs: 'thanh-toan-phuc-hoi', ProductType: 'thanh-toan-phuc-hoi',
  ProductUnit: 'thanh-toan-phuc-hoi', RehabChargeClassification: 'thanh-toan-phuc-hoi',
  RehabChargeItem: 'thanh-toan-phuc-hoi', RehabChargeItemComparison: 'thanh-toan-phuc-hoi',
  SysAgriInsuranceChargeCategory: 'thanh-toan-phuc-hoi',
  SysChargeCategoryTypeRelation: 'thanh-toan-phuc-hoi',
  SysChargeClassification: 'thanh-toan-phuc-hoi', SysChargeItem: 'thanh-toan-phuc-hoi',
  SysMedicalOrderFrequency: 'thanh-toan-phuc-hoi',
  SysMedicalRecordChargeCategory: 'thanh-toan-phuc-hoi',
  SysMedicineAuthority: 'thanh-toan-phuc-hoi',
  SysMedicineAuthorityRelation: 'thanh-toan-phuc-hoi',
  SysWardBed: 'thanh-toan-phuc-hoi', SysWardRoom: 'thanh-toan-phuc-hoi',
  Ward: 'thanh-toan-phuc-hoi',
  // Hệ thống và thông báo (5)
  CommonLibrary: 'he-thong-thong-bao', Consult: 'he-thong-thong-bao',
  Registor: 'he-thong-thong-bao', ReportManagement: 'he-thong-thong-bao',
  SysGlobalConfig: 'he-thong-thong-bao',
};

/** Họ chính của một trang theo tiền tố; '/' và trang đơn lẻ vào phiên. */
export function pageFamily(route) {
  if (route.startsWith('/to-chuc')) return 'to-chuc-phan-quyen';
  if (route.startsWith('/du-lieu-co-ban')) return 'du-lieu-co-ban-duoc';
  if (/^\/(thanh-toan|phuc-hoi|san-pham|tu-dien)/.test(route)) return 'thanh-toan-phuc-hoi';
  if (route.startsWith('/he-thong')) return 'he-thong-thong-bao';
  return 'phien-khung'; // /, login, chon-co-so, doi-mat-khau, thong-bao, gioi-thieu, forbidden
}

/** Họ chính của tuyến BFF; /api/base dùng chung mọi họ, gán phiên làm chính. */
export function bffFamily(route) {
  if (/^\/api\/(nguoi-dung|to-chuc|applications)/.test(route)) return 'to-chuc-phan-quyen';
  if (/^\/api\/(danh-muc|drug-|hosp\/suppliers)/.test(route)) return 'du-lieu-co-ban-duoc';
  if (/^\/api\/(noi-tru|print|tu-dien|visit-num)/.test(route)) return 'thanh-toan-phuc-hoi';
  if (/^\/api\/(hosp\/notice|thong-bao)/.test(route)) return 'he-thong-thong-bao';
  return 'phien-khung'; // auth, base, co-so, connection-status, doi-mat-khau, health, legacy-redirect, menu
}

/** Chia mảng đã sắp xếp thành n phần liên tục cân bằng (chênh tối đa 1). */
export function chunkBalanced(items, n) {
  const out = Array.from({ length: n }, () => []);
  const base = Math.floor(items.length / n);
  const extra = items.length % n;
  let i = 0;
  for (let r = 0; r < n; r += 1) {
    const size = base + (r < extra ? 1 : 0);
    out[r] = items.slice(i, i + size);
    i += size;
  }
  return out;
}

const PRIMARY_PERSONA = {
  'phien-khung': 'P1', 'to-chuc-phan-quyen': 'P1', 'du-lieu-co-ban-duoc': 'P2',
  'thanh-toan-phuc-hoi': 'P3', 'he-thong-thong-bao': 'P1', 'hoi-quy-cheo': 'P1',
};

/**
 * Dựng ma trận 100 vòng từ kiểm kê thật. Vòng 1–90 phủ chính mỗi
 * trang/action/controller/tuyến BFF đúng một lần theo họ; vòng
 * 91–100 hồi quy chạm lại toàn bộ trang+action theo lát cắt thứ 10,
 * vòng 100 thêm quét khách P6 + kiểm chứng không còn ZZFAKE.
 * Persona: họ chính; vòng chia hết cho 5 là P5 âm tính (ghi phải bị
 * chặn); vòng 1 và 9 khách P6 theo kịch bản đã duyệt dot-3034.
 */
export function buildPilotMatrix(inventory) {
  const readSet = new Set(inventory.readActions);
  const rounds = [];
  for (const band of ROUND_BANDS.slice(0, 5)) {
    const n = band.to - band.from + 1;
    const pages = inventory.pages.filter((p) => pageFamily(p) === band.family).sort();
    const bff = inventory.bffRoutes.filter((r) => bffFamily(r) === band.family).sort();
    const controllers = Object.keys(inventory.controllers)
      .filter((c) => CONTROLLER_FAMILY[c] === band.family).sort();
    const actions = [...inventory.readActions, ...inventory.writeActions]
      .filter((a) => CONTROLLER_FAMILY[a.split('_')[0]] === band.family).sort();
    const pageChunks = chunkBalanced(pages, n);
    const bffChunks = chunkBalanced(bff, n);
    const actionChunks = chunkBalanced(actions, n);
    // Căn trang phân bổ với kịch bản đã duyệt (vòng 1-20): trang của
    // kịch bản phải thuộc đúng vòng đó, hoán đổi 1-1 để vẫn phủ kín
    // mỗi trang đúng một vòng chính.
    for (let i = 0; i < n; i += 1) {
      const scenario = scenarioForRound(band.from + i);
      for (const route of scenario?.routes ?? []) {
        if (pageChunks[i].includes(route)) continue;
        const j = pageChunks.findIndex((chunk) => chunk.includes(route));
        if (j < 0) continue; // trang họ khác: kịch bản vẫn chạy, phủ chính ở họ của nó
        // Không lấy trang đã căn cho kịch bản vòng trước (vd '/' vòng 2).
        if ((scenarioForRound(band.from + j)?.routes ?? []).includes(route)) continue;
        const swapAt = pageChunks[i].findIndex(
          (r) => !(scenarioForRound(band.from + j)?.routes ?? []).includes(r),
        );
        if (swapAt < 0) { pageChunks[j].splice(pageChunks[j].indexOf(route), 1); pageChunks[i].push(route); }
        else {
          const tmp = pageChunks[i][swapAt];
          pageChunks[i][swapAt] = route;
          pageChunks[j][pageChunks[j].indexOf(route)] = tmp;
        }
      }
    }
    for (let i = 0; i < n; i += 1) {
      const round = band.from + i;
      const acts = actionChunks[i];
      const scenario = scenarioForRound(round);
      rounds.push({
        round, family: band.family, familyLabel: band.label,
        persona: scenario?.persona ?? (round % 5 === 0 ? 'P5'
          : acts.some((a) => a.startsWith('Rehab')) ? 'P4' : PRIMARY_PERSONA[band.family]),
        title: scenario?.title ?? `${band.label}: lát ${i + 1}/${n} của họ`,
        mode: scenario?.mode === 'guest' ? 'guest'
          : acts.some((a) => !readSet.has(a)) ? 'read+zzfake-write+negative' : 'read+negative',
        pages: pageChunks[i], bffRoutes: bffChunks[i],
        readActions: acts.filter((a) => readSet.has(a)),
        writeActions: acts.filter((a) => !readSet.has(a)),
        controllers: [...new Set(acts.map((a) => a.split('_')[0]))].sort(),
        familyControllers: controllers,
      });
    }
  }
  const allPages = [...inventory.pages].sort();
  const allActions = [...inventory.readActions, ...inventory.writeActions].sort();
  const pageChunks = chunkBalanced(allPages, 10);
  const actionChunks = chunkBalanced(allActions, 10);
  const regressionPersonas = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P1', 'P2', 'P3', 'P6'];
  for (let i = 0; i < 10; i += 1) {
    const acts = actionChunks[i];
    rounds.push({
      round: 91 + i, family: 'hoi-quy-cheo', familyLabel: 'Hồi quy chéo và bền phiên',
      persona: regressionPersonas[i],
      title: i === 9
        ? 'Quét cuối: khách P6 mọi trang/BFF, menu 61 href, không còn ZZFAKE, console sạch'
        : `Hồi quy lát ${i + 1}/10 toàn bề mặt + ca lỗi đã sửa thuộc lát`,
      mode: i === 9 ? 'guest+final-sweep' : 'regression',
      pages: pageChunks[i], bffRoutes: i === 9 ? [...inventory.bffRoutes].sort() : [],
      readActions: acts.filter((a) => readSet.has(a)),
      writeActions: acts.filter((a) => !readSet.has(a)),
      controllers: [...new Set(acts.map((a) => a.split('_')[0]))].sort(),
      familyControllers: Object.keys(inventory.controllers).sort(),
    });
  }
  return rounds;
}

/**
 * Đối chiếu ma trận với kiểm kê: phủ chính vòng 1–90 phải đủ và
 * không trùng; hồi quy 91–100 phải chạm lại đủ trang+action;
 * controller lạ (chưa khai họ) là lỗi. Trả {ok, primary, regression,
 * problems} — problems rỗng mới được coi là ma trận hợp lệ.
 */
export function coverageReport(inventory, matrix) {
  const problems = [];
  for (const c of Object.keys(inventory.controllers)) {
    if (!CONTROLLER_FAMILY[c]) problems.push(`controller chưa khai họ: ${c}`);
  }
  const tally = (rounds, pick) => {
    const seen = new Map();
    for (const r of rounds) for (const item of pick(r)) seen.set(item, (seen.get(item) ?? 0) + 1);
    return seen;
  };
  const check = (label, expected, seen, exactOnce) => {
    const missing = expected.filter((x) => !seen.has(x));
    const dup = exactOnce ? [...seen].filter(([, v]) => v > 1).map(([k]) => k) : [];
    if (missing.length) problems.push(`${label} chưa phủ: ${missing.join(', ')}`);
    if (dup.length) problems.push(`${label} trùng vòng chính: ${dup.join(', ')}`);
    return { covered: expected.length - missing.length, total: expected.length, missing, duplicates: dup };
  };
  const primary = matrix.filter((r) => r.round <= 90);
  const regression = matrix.filter((r) => r.round >= 91);
  if (matrix.length !== 100) problems.push(`ma trận có ${matrix.length} vòng, cần 100`);
  const allActions = [...inventory.readActions, ...inventory.writeActions];
  const report = {
    ok: false,
    primary: {
      pages: check('trang', inventory.pages, tally(primary, (r) => r.pages), true),
      bffRoutes: check('tuyến BFF', inventory.bffRoutes, tally(primary, (r) => r.bffRoutes), true),
      actions: check('action', allActions, tally(primary, (r) => [...r.readActions, ...r.writeActions]), true),
      controllers: check('controller', Object.keys(inventory.controllers), tally(primary, (r) => r.controllers), false),
    },
    regression: {
      pages: check('trang hồi quy', inventory.pages, tally(regression, (r) => r.pages), false),
      actions: check('action hồi quy', allActions, tally(regression, (r) => [...r.readActions, ...r.writeActions]), false),
    },
    problems,
  };
  report.ok = problems.length === 0;
  return report;
}
