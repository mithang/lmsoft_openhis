import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LEGACY_REDIRECT_HEADER,
  LEGACY_REDIRECT_PATH,
  LEGACY_ROUTE_REDIRECTS,
  resolveLegacyRedirect,
} from '@/lib/legacy-route-redirects';
import { GET } from '@/app/api/legacy-redirect/route';
import { middleware } from '@/middleware';

/**
 * dot-2537 review80 slice1 (X-01): redirect URL MVC gốc
 * {area}/{controller}/{action} + {controller}/{action} sang route Next
 * tương đương, fail-closed.
 *
 * Chỉ mapping chứng minh được cả ba phía mới vào bảng:
 *  1. ma trận verify386 dòng action đó PASS (matrixId ghi từng dòng);
 *  2. gốc thật còn sống: controller file tồn tại đúng variant
 *     Areas/[Area] hay Controllers thường VÀ view .cshtml cùng tên
 *     action tồn tại ở đúng vị trí variant đó (thiếu view = route
 *     chết kế thừa, loại — vd /SysMedicine/Form, /Duty/Form);
 *  3. đích Next là page.tsx thật trên đĩa.
 * Ngoài bảng (PARTIAL/STUB/MISSING/BLOCKED, action ghi/JSON, segment
 * {id} thừa, method khác GET/HEAD) => null, giữ 404/session như cũ.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const webRoot = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);

const AREAS = [
  'AccessManage',
  'PharmacyDrugStorage',
  'ProductManage',
  'Settlement',
  'Sys',
];

function controllerFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...controllerFiles(full));
    else if (entry.name.endsWith('Controller.cs')) out.push(full);
  }
  return out;
}

const allControllers = [
  ...controllerFiles(join(webRoot, 'Areas')),
  ...controllerFiles(join(webRoot, 'Controllers')),
].map((file) => ({ file, text: readFileSync(file, 'utf8') }));

function parseLegacy(legacy: string) {
  const seg = legacy.split('/').filter(Boolean);
  if (seg.length === 3 && AREAS.includes(seg[0])) {
    return { area: seg[0], controller: seg[1], action: seg[2] };
  }
  expect(seg).toHaveLength(2);
  return { area: null as string | null, controller: seg[0], action: seg[1] };
}

describe('dot-2537 bảng redirect MVC gốc → Next (X-01)', () => {
  it('129 mapping tường minh (dot-2845 +/Home/Notice A081, dot-2851 +2 Organize/Details A407), legacy không trùng (kể cả khác hoa/thường)', () => {
    expect(LEGACY_ROUTE_REDIRECTS).toHaveLength(129);
    const keys = LEGACY_ROUTE_REDIRECTS.map((e) => e.legacy.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
    for (const entry of LEGACY_ROUTE_REDIRECTS) {
      expect(entry.matrixId).toMatch(/^A\d{3}$/);
      expect(entry.destination.startsWith('/')).toBe(true);
      expect(entry.destination.startsWith('//')).toBe(false);
      expect(entry.destination).not.toContain('?');
      // Không vòng lặp tự redirect, không đích là API/BFF.
      expect(entry.destination.toLowerCase()).not.toBe(
        entry.legacy.toLowerCase(),
      );
      expect(entry.destination.startsWith('/api/')).toBe(false);
    }
  });

  it('mọi mapping: controller + view gốc thật đúng variant, đích là page thật', () => {
    for (const entry of LEGACY_ROUTE_REDIRECTS) {
      const { area, controller, action } = parseLegacy(entry.legacy);
      const view = area
        ? join(webRoot, 'Areas', area, 'Views', controller, `${action}.cshtml`)
        : join(webRoot, 'Views', controller, `${action}.cshtml`);
      expect(existsSync(view), `${entry.legacy} thiếu view ${view}`).toBe(true);

      const candidates = allControllers.filter((c) =>
        c.file.endsWith(`${controller}Controller.cs`),
      );
      const variantOk = candidates.some((c) =>
        area
          ? c.file.includes(join('Areas', area, 'Controllers')) &&
            c.text.includes(`[Area("${area}")]`)
          : c.file.includes(join('Controllers')) &&
            !c.file.includes(join('Areas')) &&
            !/\[Area\(/.test(c.text),
      );
      expect(variantOk, `${entry.legacy} không có controller variant`).toBe(
        true,
      );

      const page = join(
        appRoot,
        'src',
        'app',
        ...(entry.destination === '/'
          ? ['page.tsx']
          : [...entry.destination.split('/').filter(Boolean), 'page.tsx']),
      );
      expect(existsSync(page), `${entry.legacy} đích ${entry.destination}`).toBe(
        true,
      );
    }
  });

  it('resolve: đúng đích, không phân biệt hoa/thường, slash cuối, alias mặc định Index', () => {
    expect(resolveLegacyRedirect('/Sys/Duty/Index', 'GET')).toBe(
      '/to-chuc/chuc-vu',
    );
    expect(resolveLegacyRedirect('/sys/duty/index/', 'GET')).toBe(
      '/to-chuc/chuc-vu',
    );
    expect(resolveLegacyRedirect('/SYS/DUTY/FORM', 'HEAD')).toBe(
      '/to-chuc/chuc-vu',
    );
    // Program.cs gốc: {controller=Login}/{action=Index} và
    // {area}/{controller=Home}/{action=Index} — bỏ segment Index vẫn
    // là cùng action mặc định.
    expect(resolveLegacyRedirect('/Duty', 'GET')).toBe('/to-chuc/chuc-vu');
    expect(resolveLegacyRedirect('/Sys/Duty', 'GET')).toBe('/to-chuc/chuc-vu');
    expect(resolveLegacyRedirect('/Login', 'GET')).toBe('/login');
    expect(resolveLegacyRedirect('/Home', 'GET')).toBe('/');
    expect(resolveLegacyRedirect('/Login/Index', 'GET')).toBe('/login');
    expect(
      resolveLegacyRedirect(
        '/PharmacyDrugStorage/SysMedicineUsage/Form',
        'GET',
      ),
    ).toBe('/du-lieu-co-ban/cach-dung-thuoc');
    expect(resolveLegacyRedirect('/User/PersonalInfo', 'GET')).toBe(
      '/to-chuc/nguoi-dung',
    );
  });

  it('fail-closed: dead/PARTIAL/STUB/MISSING/ghi/JSON/không rõ đều null', () => {
    const denied = [
      // Route chết kế thừa: PASS/PARTIAL trên ma trận nhưng thiếu view
      // đúng variant — không redirect hộ route gốc đã chết.
      '/SysMedicine/Form', // A466 PASS nhưng không có Views/SysMedicine/Form.cshtml
      '/Duty/Form', // chỉ Areas/Sys có Form.cshtml
      '/SysChargeItem/YbbxblForm', // A240 PASS nhưng thiếu view
      '/RoleAuthorize/Index', // PARTIAL, thuộc nhóm route kế thừa chết
      '/RoleAuthorize/Form',
      '/Demo/Index', // MISSING
      '/DataMedicalInsurance/Index', // STUB
      '/SysGlobalConfig/Index', // PARTIAL
      '/CommonLibrary/Index', // PARTIAL (chỉ action con PASS mới map)
      '/AntibioticType/Index', // PARTIAL
      '/PharmacyDepartment/Index', // PARTIAL
      '/Combination/Form', // PARTIAL
      '/ModuleButton/Form', // PARTIAL
      '/Registor/Index', // PARTIAL
      '/AccessManage/Registor/Form', // PARTIAL (lưới 502 vendor DDL)
      // Action ghi/JSON/auth: không bao giờ redirect sang trang.
      '/User/SubmitForm',
      '/Staff/DeleteForm',
      '/Staff/GetGridJson',
      '/Login/CheckPwd',
      '/Login/OutLogin',
      '/Login/UALogin',
      '/ClientsData/GetClientsDataJson',
      // Details kế thừa phần lớn PARTIAL/dead — chỉ Department/Details
      // PASS + Organize/Details (dot-2851, Chi tiet chi-doc dot-2848)
      // có view thật mới vào bảng.
      '/User/Details',
      '/Ward/Details',
      // Segment {id?} thừa: bỏ id là đáp sai bản ghi âm thầm.
      '/User/Form/123',
      '/Department/Details/123',
      '/Sys/Duty/Index/123',
      // Không rõ / nguy hiểm.
      '/KhongCo/Index',
      '/Sys/KhongCo/Index',
      '/Sys', // area trần: controller mặc định Home không có trong Sys
      '//evil.example/User/Index',
      '/User\\Index',
      '/../User/Index',
      '/%2e%2e/User/Index',
      '/User/Index%2f..%2fLogin',
      '',
      '/',
      '/to-chuc/nguoi-dung', // route Next hiện hành không tự redirect
      '/login', // alias /Login đích /login: đã đúng đích, không vòng lặp
    ];
    for (const path of denied) {
      expect(resolveLegacyRedirect(path, 'GET'), path).toBeNull();
    }
    expect(resolveLegacyRedirect('/Department/Details', 'GET')).toBe(
      '/to-chuc/khoa-phong',
    );
  });

  it('fail-closed theo method: chỉ GET/HEAD, POST ghi không bị redirect', () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
      expect(resolveLegacyRedirect('/User/Index', method), method).toBeNull();
      expect(resolveLegacyRedirect('/User/Form', method), method).toBeNull();
    }
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('middleware rewrite handler, handler 307 tương đối, query gốc bị bỏ, POST đi đường cũ', async () => {
    // dot-2555: middleware không sinh Location (standalone viết lại
    // host localhost trên wire, r85); rewrite nội bộ mang pathname
    // gốc qua header, handler trả 307 tương đối giữ cookie 127.0.0.1.
    const res = middleware(
      new NextRequest('http://localhost:3533/Sys/Duty/Index?keyValue=abc', {
        headers: { host: 'localhost:3533' },
      }),
    );
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      LEGACY_REDIRECT_PATH,
    );
    const legacyPath = res.headers.get(
      `x-middleware-request-${LEGACY_REDIRECT_HEADER}`,
    );
    expect(legacyPath).toBe('/Sys/Duty/Index');
    const handlerRes = await GET(
      new NextRequest(`http://localhost:3533${LEGACY_REDIRECT_PATH}`, {
        headers: { [LEGACY_REDIRECT_HEADER]: legacyPath as string },
      }),
    );
    expect(handlerRes.status).toBe(307);
    expect(handlerRes.headers.get('location')).toBe('/to-chuc/chuc-vu');
    expect(handlerRes.headers.get('cache-control')).toContain('no-store');

    const post = middleware(
      new NextRequest('http://127.0.0.1:3533/User/SubmitForm', {
        method: 'POST',
      }),
    );
    expect(post.status).not.toBe(307);
    expect(post.headers.get('location')).toBeNull();

    // Route Next hiện hành không bị middleware redirect chen ngang:
    // không cookie session vẫn rewrite /login như cũ (không 307).
    const current = middleware(
      new NextRequest('http://127.0.0.1:3533/to-chuc/nguoi-dung'),
    );
    expect(current.status).not.toBe(307);
  });
});
