import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2975 vòng 170 — repoint SSO host/tile Base HOSP sang Next (chuẩn bị
 * cho parent deploy/live-check; slice này không deploy/login/DB).
 *
 * Gốc: SSO GetUALoginAddres match AppAPIHostName == "HOSP" (reflection theo
 * tên property SiteBaseHospWebHost) rồi ghép thẳng UALoginAddress
 * "Login/UALogin" (không slash đầu) — nên host PHẢI giữ slash cuối.
 * Next web-base-hosp đã có /Login/UALogin (dot-2962, live PASS r169),
 * cổng Next 3533. Cổng Web MVC cũ 5233 sẽ chết khi parent xóa MVC (X-34)
 * nên cả host SSO lẫn tile web-sso không được còn trỏ 5233.
 */
const repoRoot = join(process.cwd(), '..', '..', '..');
const ssoAppsettings = readFileSync(
  join(repoRoot, 'Newtouch.HIS.SSO/HIS.SSO/appsettings.json'),
  'utf8',
);
const page = readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf8');

describe('dot-2975 repoint SSO host/tile Base HOSP sang Next', () => {
  it('SSO SiteBaseHospWebHost trỏ Next 3533 giữ slash cuối, không còn 5233', () => {
    expect(ssoAppsettings).toContain(
      '"SiteBaseHospWebHost": "http://127.0.0.1:3533/"',
    );
    expect(ssoAppsettings).not.toContain('127.0.0.1:5233');
  });

  it('giữ AppAPIHostName HOSP + UALoginAddress để reflection ghép đúng URL', () => {
    expect(ssoAppsettings).toContain('"SiteBaseHospWebHost": "HOSP"');
    expect(ssoAppsettings).toContain('"UALoginAddress": "Login/UALogin"');
    // URL tile SSO sẽ ghép: host (slash cuối) + Login/UALogin.
    const host = /"SiteBaseHospWebHost": "(http[^"]+)"/.exec(ssoAppsettings)?.[1];
    expect(host).toBe('http://127.0.0.1:3533/');
    expect(`${host}Login/UALogin`).toBe(
      'http://127.0.0.1:3533/Login/UALogin',
    );
  });

  it('tile HOSP web-sso chỉ còn Next /login, không dotnetUrl/probe 5233', () => {
    expect(page).not.toContain('127.0.0.1:5233');
    const hospTile = page
      .split('\n')
      .find((line) => line.includes("appId: 'HOSP'"));
    expect(hospTile).toBeDefined();
    expect(hospTile).toContain('nextUrl: `${BASE_HOSP_NEXT_URL}/login`');
    expect(hospTile).not.toContain('dotnetUrl');
    // Mặc định Next vẫn 3533, override được bằng env khi deploy thật.
    expect(page).toContain(
      "nextUrl('NEXT_PUBLIC_BASE_HOSP_NEXT_URL', 'http://127.0.0.1:3533')",
    );
  });

  it('dotnetUrl là optional và render/probe có guard, portal khác nguyên', () => {
    expect(page).toContain('dotnetUrl?: string');
    expect(page).toContain('p.dotnetUrl ? probeUrl(p.dotnetUrl)');
    expect(page).toContain('{p.dotnetUrl ? (');
    // 10 portal còn lại vẫn giữ nút bản gốc (chưa tới lượt xóa MVC).
    expect(page.match(/dotnetUrl: 'http:\/\/127\.0\.0\.1:/g)).toHaveLength(10);
    expect(page.match(/nextUrl: `\$\{[A-Z_]+_NEXT_URL\}\/login`/g)).toHaveLength(11);
  });
});
