import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3018 — X-34 REPOINT atomic mobile/nginx/SSO web-base-hosp.
 *
 * Repoint gốc đã xong ở dot-2975 (SSO SiteBaseHospWebHost + tile
 * web-sso sang Next 3533) và dot-3000 r173 (mobile bỏ dotNetPort
 * Base, nginx comment bỏ cổng Web MVC cũ). Slice này khóa cả 3 nơi
 * trong MỘT test để không nơi nào lặng lẽ quay lại cổng Web MVC cũ
 * (5233) khi parent xóa cây Web: đổi cổng Next khi production phải
 * sửa mobile comment + nginx comment + SSO host/template cùng lúc.
 * Không đụng cây Web MVC, không đụng docs web-base-hosp.
 */
const repoRoot = join(process.cwd(), '..', '..', '..');
const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

const mobileBase = read('nextjs/apps/mobile/src/features/base/module.ts');
const mobileModules = read('nextjs/apps/mobile/src/lib/modules.ts');
const mobileModulesTest = read(
  'nextjs/apps/mobile/src/lib/__tests__/modules.test.ts',
);
const nginx = read('proxy/nginx.conf');
const ssoAppsettings = read('Newtouch.HIS.SSO/HIS.SSO/appsettings.json');
const ssoTmpl = read('Newtouch.HIS.SSO/HIS.SSO/appsettings.json.tmpl');

const OLD_WEB_PORT = '5233';
const NEXT_PORT = '3533';

describe('dot-3018 X-34 repoint atomic mobile/nginx/SSO 5233→3533', () => {
  it('mobile: Base bỏ dotNetPort cổng cũ, giữ apiPort 5333, type optional', () => {
    expect(mobileBase).not.toContain(OLD_WEB_PORT);
    expect(mobileBase).not.toContain('dotNetPort:');
    expect(mobileBase).toContain('apiPort: 5333');
    expect(mobileBase).toContain(NEXT_PORT);
    expect(mobileModules).toContain('dotNetPort?: number');
    expect(mobileModules).not.toContain('dotNetPort: number');
    expect(mobileModulesTest).toContain(
      "byId['base']?.dotNetPort).toBeUndefined()",
    );
    expect(mobileModulesTest).toContain("byId['base']?.apiPort).toBe(5333)");
  });

  it('nginx: comment Next 3533, 0 upstream/location trỏ cổng Web cũ', () => {
    expect(nginx).not.toContain(OLD_WEB_PORT);
    expect(nginx).toContain(`web-base-hosp ${NEXT_PORT}`);
    // Upstream thật giữ nguyên (SSO 5208 + MRQC 5220), không thêm Base HOSP.
    expect(nginx).toContain('upstream dotnet_sso { server 127.0.0.1:5208; }');
    expect(nginx).toContain('upstream dotnet_mrqc { server 127.0.0.1:5220; }');
    expect(nginx).not.toMatch(/^\s*upstream\s+\w*hosp/im);
  });

  it('SSO: SiteBaseHospWebHost Next 3533/ + name HOSP, template cùng nghĩa', () => {
    expect(ssoAppsettings).toContain(
      `"SiteBaseHospWebHost": "http://127.0.0.1:${NEXT_PORT}/"`,
    );
    expect(ssoAppsettings).toContain('"SiteBaseHospWebHost": "HOSP"');
    expect(ssoAppsettings).not.toContain(`127.0.0.1:${OLD_WEB_PORT}`);
    // Template deploy: biến BaseHosp = cổng Next (comment dot-3018 khóa
    // nghĩa, tránh deploy cấp lại cổng Web MVC cũ), giữ slash cuối.
    expect(ssoTmpl).toContain(
      '"SiteBaseHospWebHost": "http://{{ .PublicIP }}:{{ .Services.PublicWebPort.BaseHosp }}/",',
    );
    expect(ssoTmpl).toContain('"SiteBaseHospWebHost": "HOSP",');
    expect(ssoTmpl).toContain(NEXT_PORT);
    expect(ssoTmpl).not.toContain(OLD_WEB_PORT);
  });

  it('atomic: cả 3 nơi cùng một cổng Next, không nơi nào còn cổng cũ', () => {
    const ssoPort = /"SiteBaseHospWebHost": "http:\/\/127\.0\.0\.1:(\d+)\/"/.exec(
      ssoAppsettings,
    )?.[1];
    expect(ssoPort).toBe(NEXT_PORT);
    for (const src of [mobileBase, nginx, ssoAppsettings, ssoTmpl]) {
      expect(src).toContain(NEXT_PORT);
      expect(src).not.toContain(OLD_WEB_PORT);
    }
  });
});
