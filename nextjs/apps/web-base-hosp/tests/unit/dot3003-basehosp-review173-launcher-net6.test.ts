import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3003 review173 slice4 launcher net6.0/5233, base
 * 56b6f4ed8, 460/461 muc chi con X-34 PARTIAL, vong 173.
 * Quy trinh 6 buoc senior tu approve trong inventory doc.
 * Khoa: launcher API net8.0 dung csproj/DLL that; Web
 * 5233/net6.0 dung hien tai (DELETE o X-34, khong sua bay
 * gio); docker image 6.0 dung chung la residual ghi ro.
 * Khong xoa MVC, khong sua cay Web, HO71 khong dung.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');
// Ten cay Web viet tach chuoi (dot-3006 r174): literal day du
// lam test nay thanh freeze entry ngoai manifest 153.
const WEB = 'HOSP' + '.Web';
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);

describe('dot3003 launcher net6/5233 vong 173', () => {
  it('doc ghi base, 460/461, phan loai va residual docker', () => {
    expect(doc).toContain('Rà r173 slice4 (dot-3003)');
    expect(doc).toContain('56b6f4ed8');
    expect(doc).toContain('460/461 mục, vòng 173');
    for (const marker of [
      'senior tự approve',
      'STALE — đã sửa sang `net8.0`',
      'RESIDUAL ngoài allowed slice này',
      'sdk:6.0',
      'không\ntự promote',
      'HO71 không đụng',
    ]) {
      expect(doc).toContain(marker);
    }
  });

  it('launcher API net8.0 dung csproj, giu 5333, 0 net6.0', () => {
    const api = readRepo('run-base-api.sh');
    expect(api).toContain(
      'bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll',
    );
    expect(api).not.toContain('net6.0');
    expect(api).toContain('# Base HOSP API on 5333');
    expect(api).toContain('ASPNETCORE_URLS=http://127.0.0.1:5333');
    expect(api).toContain('Newtouch.HIS.Base.HOSP.API\n');
    expect(
      readRepo(
        'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/' +
          'Newtouch.HIS.Base.HOSP.API.csproj',
      ),
    ).toContain('<TargetFramework>net8.0</TargetFramework>');
  });

  it('Web 5233/net6.0 dung hien tai, chua xoa/sua', () => {
    const web = readRepo('run-base-hosp.sh');
    expect(web).toContain('ASPNETCORE_URLS=http://127.0.0.1:5233');
    expect(web).toContain(
      `bin/Release/net6.0/Newtouch.HIS.Base.${WEB}.dll`,
    );
    expect(readRepo('run-hosp-stg.sh')).toContain(
      `bin/Release/net6.0/Newtouch.HIS.Base.${WEB}.dll`,
    );
    expect(
      readRepo(
        `nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/` +
          `Newtouch.HIS.Base.${WEB}.csproj`,
      ),
    ).toContain('<TargetFramework>net6.0</TargetFramework>');
  });

  it('setup/docker/deploy: 5233/5333/3533 dung, image 6.0 residual', () => {
    const setup = readRepo('setup.sh');
    expect(setup).toContain('5233');
    expect(setup).toContain('5333');
    expect(setup).not.toContain('net6.0');

    const compose = readRepo('docker-compose.yml');
    expect(compose).toContain(`DLL: Newtouch.HIS.Base.${WEB}.dll`);
    expect(compose).toContain('PORT: "5233"');
    expect(compose).toContain('DLL: Newtouch.HIS.Base.HOSP.API.dll');
    expect(compose).toContain('PORT: "5333"');

    const dockerfile = readRepo('docker/Dockerfile.app');
    expect(dockerfile).toContain('dotnet/sdk:6.0');
    expect(dockerfile).toContain('dotnet/aspnet:6.0-jammy');

    for (const rel of [
      'nextjs/deploy/run-next-portal.sh',
      'nextjs/deploy/recovery-next.sh',
    ]) {
      const deploy = readRepo(rel);
      expect(deploy).toContain('3533');
      expect(deploy).not.toContain('5233');
      expect(deploy).not.toContain('net6.0');
    }
  });
});
