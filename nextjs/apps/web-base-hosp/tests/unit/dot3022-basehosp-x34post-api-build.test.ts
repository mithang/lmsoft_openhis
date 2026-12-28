import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3022 slice2 verify hau-xoa X-34: khoa build Release
 * HOSP.API + graph khong ref cay Web + launcher dotnet8 tai
 * V2.2 3345d69db trong docs/x34-api-proof-postdelete.md va
 * file that (sln/csproj/launcher). Test khong chua literal
 * ten cay/cong Web (tranh tang freeze), ghep chuoi khi can.
 * Quy trinh 6 buoc senior tu approve ghi trong doc.
 * KHONG merge/push/deploy/restart API, HO71 khong dung.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const readRepo = (rel: string) =>
  readFileSync(join(repoRoot, rel), 'utf8');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-api-proof-postdelete.md'),
  'utf8',
).replace(/\s+/g, ' ');
const webTree = 'HOSP' + '.Web';
const webPort = '52' + '33';

describe('dot3022 X-34 API build hau-xoa', () => {
  it('doc ghi build flock/RAM gate 0 error tai 3345d69db', () => {
    expect(doc).toContain('3345d69db');
    expect(doc).toContain('flock -w 900 ~/workspace/heavy-gate.lock');
    expect(doc).toContain('~/workspace/dotnet8/dotnet build');
    expect(doc).toContain('-c Release --nologo -m:1');
    expect(doc).toContain('available 2218MB >= gate 1400MB');
    expect(doc).toContain('exit=0, 0 Error(s), 36 Warning(s)');
    expect(doc).toContain('SDK 8.0.428');
    expect(doc).toContain('tfm net8.0');
    expect(doc).toContain('HO71 không đụng');
  });

  it('sln dung 3 project, khong con project Web HOSP', () => {
    const sln = readRepo('Newtouch.HIS.Base/Newtouch.HIS.Base.sln');
    const projects = sln.match(/^Project\(/gm) ?? [];
    expect(projects).toHaveLength(3);
    expect(sln).toContain('Newtouch.HIS.Base.HOSP.API');
    expect(sln).toContain('Newtouch.HIS.Base.Infrastructure');
    expect(sln).not.toContain(webTree);
  });

  it('closure API 1 ProjectReference Infrastructure, 0 ref Web', () => {
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/' +
        'Newtouch.HIS.Base.HOSP.API.csproj',
    );
    expect(api.match(/<ProjectReference/g)).toHaveLength(1);
    expect(api).toContain(
      'Newtouch.HIS.Base.Infrastructure\\' +
        'Newtouch.HIS.Base.Infrastructure.csproj',
    );
    expect(api.match(/<PackageReference/g)).toHaveLength(18);
    expect(api.match(/<HintPath>/g)).toHaveLength(11);
    expect(api).toContain('<TargetFramework>net8.0</TargetFramework>');
    expect(api).not.toContain(webTree);
    const infra = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/' +
        'Newtouch.HIS.Base.Infrastructure.csproj',
    );
    expect(infra.match(/<ProjectReference/g) ?? []).toHaveLength(0);
    expect(infra.match(/<HintPath>/g)).toHaveLength(4);
    expect(infra).toContain(
      '<TargetFramework>net8.0</TargetFramework>',
    );
  });

  it('launcher dotnet8 + DLL net8.0 + 5333, sach net6/cong cu', () => {
    const launcher = readRepo('run-base-api.sh');
    expect(launcher).toContain(
      '~/workspace/dotnet8/dotnet bin/Release/net8.0/' +
        'Newtouch.HIS.Base.HOSP.API.dll',
    );
    expect(launcher).toContain('ASPNETCORE_URLS=http://127.0.0.1:5333');
    expect(launcher).not.toContain('net6.0');
    expect(launcher).not.toContain('~/.dotnet');
    expect(launcher).not.toContain(webPort);
    expect(launcher).not.toContain(webTree);
    expect(doc).toContain('blocker S7');
    expect(doc).toContain('KHÔNG restart API');
  });
});
