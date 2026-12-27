/* global document, CSS, getComputedStyle -- chỉ dùng trong collectControlsInPage chạy ở trình duyệt */
/**
 * dot-2938 (review165 slice5, X-21): thư viện thuần cho harness
 * re-sweep boundingBox 35 route — chuẩn hóa cách đo ad-hoc của
 * web-checker r162–r164 (check.py controls44) thành một nguồn duy
 * nhất để mọi vòng sau đo giống nhau. Senior tự approve:
 *
 * - Mẫu số: đúng 35 route unique của sweep r162/r163/r164
 *   (FAMILIES unique + /he-thong/thu-vien-chung), giữ nguyên thứ
 *   tự để đối chiếu lịch sử 155 (r162) → 158 (r163) → 4 (r164).
 * - Đo CẢ hai chiều: control under44 khi w<44 HOẶC h<44 (bản cũ
 *   chỉ h<44, sót nút hẹp); báo riêng under44_h/under44_w.
 * - Loại sr-only ĐÚNG nghĩa: chỉ loại khi có class token sr-only
 *   (ở chính phần tử hoặc tổ tiên) VÀ computed style thật sự ẩn
 *   thị giác (clip rect 0 / clip-path inset(50%) / hộp ≤1.5px
 *   position absolute|fixed). Phần tử mang class sr-only nhưng
 *   đang hiện thật (vd skip-link khi focus, focus:not-sr-only)
 *   vẫn bị đo — không loại oan, không sót.
 * - Checkbox/radio: đếm riêng (tổng/checked/under44 thô) và kèm
 *   hộp label bọc/gắn for= làm target hiệu dụng; verdict chính
 *   vẫn theo hộp thô để so được với r162–r164 (strict), cột hiệu
 *   dụng giúp phân biệt ca label ≥44px.
 * - Dialog UserSelector (/to-chuc/nguoi-dung): đếm control trong
 *   dialog tách khỏi trang, kèm Escape đóng + focus trả nút mở.
 * - Ngưỡng 43.5px: dung sai sub-pixel làm tròn của trình duyệt,
 *   min-h/min-w-[44px] cho đúng 44 nên không nới verdict thật.
 *
 * File này không login, không mạng, không DB — chỉ logic thuần +
 * hàm thu thập chạy trong trang (page.evaluate). Việc đăng nhập
 * thuộc web-checker (1 login/đợt); harness nhận --storage-state.
 */

export const MIN_TARGET_PX = 44;
export const EPSILON_PX = 0.5;

export const ROUTES_35 = [
  '/',
  '/du-lieu-co-ban/loai-khang-sinh',
  '/to-chuc/vai-tro',
  '/du-lieu-co-ban/danh-muc-thu-phi',
  '/du-lieu-co-ban/vat-tu',
  '/du-lieu-co-ban/danh-muc-thuoc',
  '/du-lieu-co-ban/nha-cung-cap-thuoc',
  '/du-lieu-co-ban/chan-doan',
  '/tu-dien',
  '/du-lieu-co-ban/dan-toc',
  '/thanh-toan/giuong-benh',
  '/thanh-toan/co-so-bao-hiem-y-te',
  '/to-chuc/ung-dung',
  '/to-chuc/phan-quyen',
  '/to-chuc/khoa-phong',
  '/to-chuc/nguoi-dung',
  '/to-chuc/nhan-vien',
  '/to-chuc/du-an',
  '/to-chuc',
  '/to-chuc/to-hop',
  '/chon-co-so',
  '/to-chuc/chuc-vu',
  '/thong-bao',
  '/to-chuc/nut-chuc-nang',
  '/san-pham/don-vi-san-pham',
  '/thanh-toan/phan-loai-bao-hiem-nong-nghiep',
  '/thanh-toan/khu-phong',
  '/he-thong/bao-cao',
  '/he-thong/tu-van',
  '/du-lieu-co-ban/quoc-tich',
  '/du-lieu-co-ban/chung-hau-dong-y',
  '/phuc-hoi/phan-loai-phi',
  '/phuc-hoi/hang-muc-phi',
  '/phuc-hoi/doi-chieu-hang-muc',
  '/he-thong/thu-vien-chung',
];

export const DIALOG_ROUTE = '/to-chuc/nguoi-dung';
export const DIALOG_OPENER_TEXT = 'Mở hộp chọn người dùng';
// dot-2949 (review166 slice3b): checkbox người dùng trong cây
// dialog (UserSelectorDialog gắn data-user-selector-check) —
// dấu hiệu cây đã tải xong để đo in-dialog, xem
// classifyDialogTreeState/dialogTreeFactsInPage bên dưới.
export const DIALOG_TREE_CHECKBOX_SELECTOR =
  'input[data-user-selector-check]';

export const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

export const CONTROL_SELECTOR = [
  'button',
  'a[href]',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  '[role="button"]',
  '[role="tab"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
].join(',');

const round1 = (n) => Math.round(n * 10) / 10;

/** Hộp có dưới ngưỡng 44px (trừ dung sai sub-pixel) hay không. */
export function isUnder44(width, height) {
  const limit = MIN_TARGET_PX - EPSILON_PX;
  return width < limit || height < limit;
}

/**
 * Phân loại một control từ dữ kiện đo trong trang.
 * fact: {tag,type,role,w,h,display,visibility,srOnlyClass,clip,
 * clipPath,position,labelW,labelH,inDialog,checked,disabled,...}
 */
export function classifyControl(fact) {
  const rendered =
    fact.w > 0 &&
    fact.h > 0 &&
    fact.display !== 'none' &&
    fact.visibility !== 'hidden' &&
    fact.visibility !== 'collapse';
  const visuallyHidden =
    fact.clip === 'rect(0px, 0px, 0px, 0px)' ||
    fact.clipPath === 'inset(50%)' ||
    (fact.w <= 1.5 &&
      fact.h <= 1.5 &&
      (fact.position === 'absolute' || fact.position === 'fixed'));
  const srOnlyExcluded = Boolean(fact.srOnlyClass) && visuallyHidden;
  const measured = rendered && !srOnlyExcluded;
  const under44 = measured && isUnder44(fact.w, fact.h);
  const isCheckbox =
    (fact.tag === 'input' &&
      (fact.type === 'checkbox' || fact.type === 'radio')) ||
    fact.role === 'checkbox' ||
    fact.role === 'radio' ||
    fact.role === 'switch';
  const effectiveW = Math.max(fact.w, fact.labelW ?? 0);
  const effectiveH = Math.max(fact.h, fact.labelH ?? 0);
  return {
    ...fact,
    w: round1(fact.w),
    h: round1(fact.h),
    rendered,
    srOnlyExcluded,
    measured,
    under44,
    under44H: measured && fact.h < MIN_TARGET_PX - EPSILON_PX,
    under44W: measured && fact.w < MIN_TARGET_PX - EPSILON_PX,
    isCheckbox,
    effectiveW: round1(effectiveW),
    effectiveH: round1(effectiveH),
    under44Effective: measured && isUnder44(effectiveW, effectiveH),
  };
}

function countBy(items, keyOf) {
  const out = {};
  for (const item of items) {
    const key = keyOf(item);
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}

/** Tổng hợp một lượt đo (1 route × 1 viewport, hoặc phạm vi dialog). */
export function summarizeControls(facts) {
  const controls = facts.map(classifyControl);
  const measured = controls.filter((c) => c.measured);
  const under44 = measured.filter((c) => c.under44);
  const checkboxes = measured.filter((c) => c.isCheckbox);
  const inDialog = measured.filter((c) => c.inDialog);
  const slim = (c) => ({
    tag: c.tag,
    type: c.type ?? null,
    role: c.role ?? null,
    id: c.id ?? null,
    name: c.name ?? null,
    text: c.text ?? '',
    w: c.w,
    h: c.h,
    x: round1(c.x ?? 0),
    y: round1(c.y ?? 0),
    inDialog: Boolean(c.inDialog),
    disabled: Boolean(c.disabled),
    ...(c.isCheckbox
      ? {
          checked: Boolean(c.checked),
          effectiveW: c.effectiveW,
          effectiveH: c.effectiveH,
          under44Effective: c.under44Effective,
        }
      : {}),
  });
  return {
    controlsTotal: controls.length,
    controlsMeasured: measured.length,
    srOnlyExcluded: controls.filter((c) => c.srOnlyExcluded).length,
    notRendered: controls.filter((c) => !c.rendered).length,
    under44: under44.length,
    under44H: measured.filter((c) => c.under44H).length,
    under44W: measured.filter((c) => c.under44W).length,
    under44Effective: measured.filter((c) => c.under44Effective).length,
    byTag: countBy(measured, (c) => c.tag),
    checkbox: {
      total: checkboxes.length,
      checked: checkboxes.filter((c) => c.checked).length,
      under44Raw: checkboxes.filter((c) => c.under44).length,
      under44Effective: checkboxes.filter((c) => c.under44Effective)
        .length,
    },
    dialog: {
      controlsMeasured: inDialog.length,
      under44: inDialog.filter((c) => c.under44).length,
      checkboxTotal: inDialog.filter((c) => c.isCheckbox).length,
    },
    // Danh sách ĐẦY ĐỦ control under44 (bản cũ cắt sample 6/15,
    // không truy được residual) — phân theo route ở tầng trên.
    under44Controls: under44.map(slim),
  };
}

/**
 * dot-2949 (review166 slice3b): phân loại trạng thái cây dialog
 * từ dữ kiện trong trang (dialogTreeFactsInPage). Chỉ 'loaded'
 * (hết loading + có checkbox người dùng thật) mới được đo
 * in-dialog; 'error'/'empty'/'missing' là chưa-đo-được (CLI
 * throw -> status error), 'loading' thì chờ tiếp. Chưa có
 * checkbox lẫn thông điệp rỗng cũng là 'loading' — đo vội lúc
 * cây chưa render chỉ thấy chrome hộp và cho under44=0 giả.
 */
export function classifyDialogTreeState(facts) {
  if (!facts?.found) return 'missing';
  if (facts.error) return 'error';
  if (facts.loading) return 'loading';
  if (facts.checkboxCount > 0) return 'loaded';
  if (facts.emptyMessage) return 'empty';
  return 'loading';
}

/**
 * Tổng hợp toàn đợt: routes = [{route, viewport, http,
 * ...summary|error}], dialogChecks = lượt dialog riêng (cùng
 * object gắn vào hàng route dialog nếu hàng đó có trong mẫu).
 * dot-2949: dialogUnder44 lấy từ summary đo thật in-dialog của
 * dialogChecks — KHÔNG lấy dialog.under44 của lượt quét trang
 * (hộp đang đóng nên luôn 0; r165 dialog check lỗi mà số này
 * vẫn in 0 như đã đo). Check lỗi/thiếu summary hoặc không chạy
 * dialog thì dialogUnder44=null (chưa đo) kèm dialogMeasured
 * false, không nuốt lỗi thành 0. Check không gắn được vào hàng
 * route (--routes subset) vẫn vào verdict qua tham số riêng.
 */
export function summarizeSweep(routeResults, dialogChecks = []) {
  const checks = [];
  const seen = new Set();
  for (const check of [
    ...routeResults.map((r) => r.dialogCheck),
    ...dialogChecks,
  ]) {
    if (!check || seen.has(check)) continue;
    seen.add(check);
    checks.push(check);
  }
  // Check error không tính là đã đo kể cả khi summary dở dang
  // còn sót (lỗi sau lúc đo, vd Escape hỏng): null chưa-đo.
  const measuredUnder44 = (check) =>
    check.status !== 'error' &&
    typeof check.summary?.under44 === 'number'
      ? check.summary.under44
      : null;
  const byViewport = {};
  for (const name of Object.keys(VIEWPORTS)) {
    const rows = routeResults.filter((r) => r.viewport === name);
    const ok = rows.filter((r) => !r.error);
    const vpChecks = checks.filter((c) => c.viewport === name);
    const vpMeasured = vpChecks
      .map(measuredUnder44)
      .filter((n) => n !== null);
    const dialogMeasured =
      vpChecks.length > 0 && vpMeasured.length === vpChecks.length;
    byViewport[name] = {
      routes: rows.length,
      routesOk: ok.length,
      routesError: rows.length - ok.length,
      routesUnder44: ok.filter((r) => r.under44 > 0).map((r) => r.route),
      routesClean: ok.filter((r) => r.under44 === 0).length,
      totalUnder44: ok.reduce((n, r) => n + r.under44, 0),
      totalUnder44Effective: ok.reduce(
        (n, r) => n + r.under44Effective,
        0,
      ),
      checkboxTotal: ok.reduce((n, r) => n + r.checkbox.total, 0),
      checkboxUnder44Raw: ok.reduce(
        (n, r) => n + r.checkbox.under44Raw,
        0,
      ),
      dialogUnder44: dialogMeasured
        ? vpMeasured.reduce((n, v) => n + v, 0)
        : null,
      dialogMeasured,
      dialogChecks: vpChecks.length,
      dialogChecksError: vpChecks.filter((c) => c.status === 'error')
        .length,
      overflowRoutes: ok
        .filter((r) => (r.overflowPx ?? 0) > 0)
        .map((r) => r.route),
    };
  }
  const pass =
    routeResults.length > 0 &&
    routeResults.every((r) => !r.error && r.under44 === 0) &&
    checks.every(
      (c) => c.status === 'pass' && measuredUnder44(c) === 0,
    );
  return { byViewport, verdict: pass ? 'PASS' : 'FAIL' };
}

export function parseArgs(argv) {
  const opts = {
    baseUrl: 'http://127.0.0.1:3533',
    storageState: null,
    out: null,
    browser: 'firefox',
    routes: [...ROUTES_35],
    viewports: Object.keys(VIEWPORTS),
    settleMs: 2500,
    dialog: true,
    buildId: null,
  };
  const valueFlags = {
    '--base-url': 'baseUrl',
    '--storage-state': 'storageState',
    '--out': 'out',
    '--browser': 'browser',
    '--build-id': 'buildId',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg in valueFlags) {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        throw new Error(`thiếu giá trị cho ${arg}`);
      }
      opts[valueFlags[arg]] = value;
      i += 1;
    } else if (arg === '--routes') {
      const value = argv[i + 1];
      if (!value) throw new Error('thiếu giá trị cho --routes');
      opts.routes = value.split(',').map((r) => r.trim()).filter(Boolean);
      i += 1;
    } else if (arg === '--viewports') {
      const value = argv[i + 1];
      if (!value) throw new Error('thiếu giá trị cho --viewports');
      opts.viewports = value.split(',').map((v) => v.trim()).filter(Boolean);
      i += 1;
    } else if (arg === '--settle-ms') {
      const value = Number(argv[i + 1]);
      if (!Number.isFinite(value) || value < 0) {
        throw new Error('--settle-ms phải là số >= 0');
      }
      opts.settleMs = value;
      i += 1;
    } else if (arg === '--no-dialog') {
      opts.dialog = false;
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else {
      throw new Error(`tham số không rõ: ${arg}`);
    }
  }
  if (!/^https?:\/\/127\.0\.0\.1(:\d+)?$/.test(opts.baseUrl)) {
    throw new Error(
      '--base-url phải là http(s)://127.0.0.1[:port] (cookie host-bound, không localhost)',
    );
  }
  if (!['firefox', 'chromium'].includes(opts.browser)) {
    throw new Error('--browser chỉ nhận firefox|chromium');
  }
  for (const v of opts.viewports) {
    if (!(v in VIEWPORTS)) throw new Error(`viewport không rõ: ${v}`);
  }
  if (opts.viewports.length === 0) throw new Error('cần >=1 viewport');
  if (opts.routes.length === 0) throw new Error('cần >=1 route');
  for (const r of opts.routes) {
    if (!r.startsWith('/')) throw new Error(`route phải bắt đầu /: ${r}`);
  }
  if (new Set(opts.routes).size !== opts.routes.length) {
    throw new Error('route trùng nhau');
  }
  return opts;
}

/**
 * Hàm thu thập chạy TRONG trang qua page.evaluate — phải tự chứa
 * (không tham chiếu biến ngoài). Trả dữ kiện thô; phân loại ở
 * classifyControl để test thuần không cần trình duyệt.
 * scopeSelector: null = toàn trang; '[role="dialog"]' = chỉ dialog.
 */
export function collectControlsInPage({ selector, scopeSelector }) {
  const scope = scopeSelector
    ? document.querySelector(scopeSelector)
    : document;
  if (!scope) return { found: false, controls: [], overflowPx: 0 };
  const hasSrOnlyToken = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const cls = typeof node.className === 'string' ? node.className : '';
      if (cls.split(/\s+/).includes('sr-only')) return true;
    }
    return false;
  };
  const labelOf = (el) =>
    el.closest('label') ||
    (el.id
      ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`)
      : null);
  const controls = [...scope.querySelectorAll(selector)].map((el) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const label = labelOf(el);
    const labelRect = label ? label.getBoundingClientRect() : null;
    // Input: value mặc định checkbox là 'on' vô nghĩa — ưu tiên
    // aria-label/nhãn label/name để truy residual theo tên thật.
    const text = (
      el.tagName === 'INPUT'
        ? el.getAttribute('aria-label') ||
          label?.innerText ||
          el.getAttribute('placeholder') ||
          el.getAttribute('name') ||
          ''
        : el.innerText ||
          el.getAttribute('aria-label') ||
          el.getAttribute('title') ||
          ''
    )
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 60);
    return {
      tag: el.tagName.toLowerCase(),
      type: el.getAttribute('type'),
      role: el.getAttribute('role'),
      id: el.id || null,
      name: el.getAttribute('name'),
      text,
      x: rect.x,
      y: rect.y,
      w: rect.width,
      h: rect.height,
      display: style.display,
      visibility: style.visibility,
      position: style.position,
      clip: style.clip,
      clipPath: style.clipPath,
      srOnlyClass: hasSrOnlyToken(el),
      inDialog: Boolean(el.closest('[role="dialog"], dialog')),
      disabled: Boolean(el.disabled) || el.getAttribute('aria-disabled') === 'true',
      checked: Boolean(el.checked) || el.getAttribute('aria-checked') === 'true',
      labelW: labelRect ? labelRect.width : 0,
      labelH: labelRect ? labelRect.height : 0,
    };
  });
  return {
    found: true,
    controls,
    overflowPx: Math.max(
      0,
      document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  };
}

/**
 * dot-2949 (review166 slice3b): dữ kiện trạng thái cây dialog
 * chạy TRONG trang qua page.evaluate — tự chứa như
 * collectControlsInPage. Chỉ trích dữ kiện thô trong vùng cây
 * ([role="region"] của UserSelectorDialog: loading/lỗi/rỗng ở
 * đó, tránh nhầm role=alert lỗi xác nhận ở chân hộp); phân
 * loại ở classifyDialogTreeState để test thuần. CLI poll hàm
 * này tới khi 'loaded' mới đo in-dialog.
 */
export function dialogTreeFactsInPage() {
  const dialog = document.querySelector('[role="dialog"]');
  if (!dialog) {
    return {
      found: false,
      loading: false,
      error: false,
      emptyMessage: false,
      checkboxCount: 0,
    };
  }
  const region = dialog.querySelector('[role="region"]') ?? dialog;
  const text = region.innerText ?? '';
  const alert = region.querySelector('[role="alert"]');
  return {
    found: true,
    loading: text.includes('Đang tải cây người dùng'),
    error: Boolean(alert && (alert.innerText ?? '').trim()),
    emptyMessage: text.includes('Không có người dùng nào'),
    checkboxCount: dialog.querySelectorAll(
      'input[data-user-selector-check]',
    ).length,
  };
}
