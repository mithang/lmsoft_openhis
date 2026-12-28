import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2985 vòng 171 — verify SSO tile/host config repo vs runtime
 * (slice chỉ đọc runtime, không restart/deploy; web-checker làm live).
 *
 * dot-2975 đã repoint appsettings.json SiteBaseHospWebHost 5233→3533 và
 * tile HOSP web-sso bỏ dotnetUrl. Hai defect config còn sót trong phạm vi
 * SSO tile/host:
 * 1. appsettings.json.tmpl THIẾU HẲN SiteBaseHospWebHost (AppAPIHost) +
 *    "HOSP" (AppAPIHostName): deploy theo template thì
 *    GetUALoginAddres reflection không match appId HOSP → addr null →
 *    tile SSO chết âm thầm. Bổ sung biến template theo đúng convention
 *    .Services.PublicWebPort.<Tên> của các portal web khác (Base, Sett…):
 *    BaseHosp = cổng Next web-base-hosp (staging 3533, production do
 *    deploy tooling cấp). Thiếu biến phải lỗi to lúc render template,
 *    không được null âm thầm.
 * 2. .env.local.example web-sso thiếu NEXT_PUBLIC_BASE_HOSP_NEXT_URL:
 *    người deploy không biết biến override tile HOSP (NEXT_PUBLIC_* bị
 *    inline lúc build nên phải đặt trước rebuild, restart không đủ).
 */
const repoRoot = join(process.cwd(), '..', '..', '..');
const ssoDir = join(repoRoot, 'Newtouch.HIS.SSO/HIS.SSO');
const appsettings = readFileSync(join(ssoDir, 'appsettings.json'), 'utf8');
const tmpl = readFileSync(join(ssoDir, 'appsettings.json.tmpl'), 'utf8');
const envExample = readFileSync(join(process.cwd(), '.env.local.example'), 'utf8');
const page = readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf8');

describe('dot-2985 SSO tile/host Base HOSP — template + env example khớp appsettings', () => {
  it('appsettings.json giữ host Next 3533 slash cuối + name HOSP (dot-2975)', () => {
    expect(appsettings).toContain(
      '"SiteBaseHospWebHost": "http://127.0.0.1:3533/"',
    );
    expect(appsettings).toContain('"SiteBaseHospWebHost": "HOSP"');
    expect(appsettings).not.toContain('127.0.0.1:5233');
  });

  it('template có đủ host BaseHosp (slash cuối) + AppAPIHostName HOSP', () => {
    expect(tmpl).toContain(
      '"SiteBaseHospWebHost": "http://{{ .PublicIP }}:{{ .Services.PublicWebPort.BaseHosp }}/",',
    );
    expect(tmpl).toContain('"SiteBaseHospWebHost": "HOSP",');
    expect(tmpl).toContain('"UALoginAddress": "Login/UALogin"');
    expect(tmpl).not.toContain('5233');
    // Host đứng ngay sau SiteBaseWebHost như appsettings.json (dễ rà diff).
    expect(tmpl.indexOf('"SiteBaseWebHost": "http')).toBeLessThan(
      tmpl.indexOf('"SiteBaseHospWebHost": "http'),
    );
    expect(tmpl.indexOf('"SiteBaseHospWebHost": "http')).toBeLessThan(
      tmpl.indexOf('"SiteSettAPIHost"'),
    );
  });

  it('.env.local.example khai NEXT_PUBLIC_BASE_HOSP_NEXT_URL=3533 cho tile', () => {
    expect(envExample).toContain(
      'NEXT_PUBLIC_BASE_HOSP_NEXT_URL=http://127.0.0.1:3533',
    );
    expect(envExample).not.toContain('5233');
  });

  it('tile HOSP vẫn chỉ Next /login, không dotnetUrl 5233 (dot-2975)', () => {
    expect(page).not.toContain('127.0.0.1:5233');
    const hospTile = page
      .split('\n')
      .find((line) => line.includes("appId: 'HOSP'"));
    expect(hospTile).toContain('nextUrl: `${BASE_HOSP_NEXT_URL}/login`');
    expect(hospTile).not.toContain('dotnetUrl');
  });
});
