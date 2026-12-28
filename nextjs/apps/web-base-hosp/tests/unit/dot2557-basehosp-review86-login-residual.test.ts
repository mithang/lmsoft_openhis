import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { GET as returnSsoHomeGET } from '@/app/api/auth/return-sso-home/route';
import { INVENTORY_COUNT } from '@/lib/inventory-count';
import { resolveSsoHomeUrl } from '@/lib/login-target';

/**
 * dot-2557 review86 slice3 — A095 Login/OprBeforeSave + A096
 * Login/ReturnSSOHome residual (đối chiếu gốc .NET thật, không chép
 * ma trận):
 * - A095: OprBeforeSave là hook vòng đời đăng nhập, không phải action
 *   UI cần route Next: base LoginBaseController khai
 *   `public virtual void OprBeforeSave(OperatorModel)` thân rỗng, chỉ
 *   được gọi nội bộ trong CheckLogin ngay trước AddCurrent; override
 *   HOSP cũng rỗng, không [HttpGet]/[HttpPost], return void, không
 *   view/link nào ở HOSP.Web trỏ tới. Hành vi quan sát được = không
 *   enrich gì trước khi lưu phiên — Next login trực tiếp không enrich
 *   là đúng gốc. Inventory-count đã xếp nó vào
 *   nonIactionJsonSignatures (dòng ma trận, không phải action UI).
 * - A096: gốc link "Về trang chủ" ở Home/Index (header, cạnh Đăng
 *   xuất) khi cookieLoginFlag == "SSO", href ~/Login/ReturnSSOHome.
 *   Next route /api/auth/return-sso-home đã có từ dot-2515 (live r73
 *   302 đúng SSO) nhưng chưa có link UI; Shell.tsx cấm đụng nên wiring
 *   ở header trang chủ (src/app/page.tsx, ngoài Shell) bằng thẻ <a>
 *   thường — TUYỆT ĐỐI không next/link vì prefetch sẽ GET route hủy
 *   phiên. Session Next không mang cờ LoginFromFlag nên không lọc
 *   theo nguồn đăng nhập như gốc (không đổi kiến trúc session); route
 *   fail-closed: thiếu/sai SSO_URL -> /login như gốc thiếu SSOHomeHost.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot');
const hospLogin = readFileSync(join(hospWeb, 'Controllers', 'LoginController.cs'), 'utf8');
const baseLogin = readFileSync(
  join(repoRoot, 'Newtouch.HIS.SSO', 'NewtouchHIS.Framework.Web', 'Controllers', 'LoginBaseController.cs'),
  'utf8',
);
const homeIndex = readFileSync(join(hospWeb, 'Views', 'Home', 'Index.cshtml'), 'utf8');
const dashboard = readFileSync(join(appRoot, 'src', 'app', 'page.tsx'), 'utf8');
const shell = readFileSync(join(appRoot, 'src', 'components', 'Shell.tsx'), 'utf8');

function cshtmlFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...cshtmlFiles(full));
    else if (entry.name.endsWith('.cshtml')) out.push(full);
  }
  return out;
}

afterEach(() => {
  delete process.env.SSO_URL;
});

describe('dot2557 A095 OprBeforeSave — hook rỗng, không phải action UI cần route', () => {
  it('override HOSP: void, thân rỗng, không thuộc tính HTTP verb', () => {
    const m = hospLogin.match(
      /((?:\[[^\]]+\]\s*)*)public override void OprBeforeSave\(OperatorModel opr\)\s*\{\s*\}/,
    );
    expect(m, 'override OprBeforeSave rỗng ở HOSP LoginController').not.toBeNull();
    expect(m?.[1] ?? '').not.toMatch(/Http(Get|Post|Put|Delete)/);
    expect(hospLogin.match(/OprBeforeSave/g)).toHaveLength(1);
  });

  it('base: virtual void thân rỗng, đúng 1 call site nội bộ trong CheckLogin trước AddCurrent', () => {
    expect(baseLogin).toMatch(/public virtual void OprBeforeSave\(OperatorModel opr\)\s*\{\s*\}/);
    expect(baseLogin.match(/OprBeforeSave/g)).toHaveLength(2);
    const call = baseLogin.indexOf('OprBeforeSave(userOpr);');
    const add = baseLogin.indexOf('OperatorProvider.AddCurrent(userOpr);');
    expect(call).toBeGreaterThan(-1);
    expect(add).toBeGreaterThan(call);
  });

  it('không view/link Web gốc nào trỏ OprBeforeSave; inventory xếp non-IActionResult', () => {
    for (const file of cshtmlFiles(join(hospWeb, 'Views'))) {
      expect(readFileSync(file, 'utf8'), file).not.toContain('OprBeforeSave');
    }
    expect(INVENTORY_COUNT.nonIactionJsonSignatures).toContain('LoginController/OprBeforeSave');
  });
});

describe('dot2557 A096 ReturnSSOHome — link UI ngoài Shell, fail-closed', () => {
  it('gốc: link "Về trang chủ" ở Home/Index khi cookieLoginFlag == "SSO"', () => {
    expect(homeIndex).toContain('if (cookieLoginFlag == "SSO")');
    expect(homeIndex).toMatch(/href="~\/Login\/ReturnSSOHome"[^<]*<i[^>]*><\/i>Về trang chủ/);
  });

  it('Next: header trang chủ có <a> thường "Về trang chủ SSO" -> return-sso-home (không prefetch hủy phiên)', () => {
    const m = dashboard.match(/<a\s[^>]*href="\/api\/auth\/return-sso-home"[^>]*>([\s\S]*?)<\/a>/);
    expect(m, 'link return-sso-home ở src/app/page.tsx').not.toBeNull();
    expect(m?.[1]).toContain('Về trang chủ SSO');
    // Không wiring trong Shell.tsx (cấm đụng slice này) và không
    // next/link tới route hủy phiên (prefetch = GET = mất phiên).
    expect(shell).not.toContain('return-sso-home');
    expect(dashboard).not.toMatch(/<Link[^>]*href="\/api\/auth\/return-sso-home"/);
  });

  it('fail-closed: thiếu/sai SSO_URL -> 302 /login như gốc thiếu SSOHomeHost', async () => {
    expect(resolveSsoHomeUrl(undefined)).toBeNull();
    expect(resolveSsoHomeUrl('javascript:alert(1)')).toBeNull();
    const req = {
      cookies: { get: () => undefined },
      headers: { get: () => null },
      nextUrl: new URL('http://127.0.0.1:3533/api/auth/return-sso-home'),
      url: 'http://127.0.0.1:3533/api/auth/return-sso-home',
    } as never;
    const res = await returnSsoHomeGET(req);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/login');
  });
});
