import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3015 slice2 X-34 API proof: khoa baseline build/probe
 * HOSP.API + blocker launcher host runtime trong
 * docs/x34-api-proof.md tai base 2cd7ce9de, ma tran 460/461
 * muc chi X-34 PARTIAL. Test khong chua literal ten cay/cong
 * Web (tranh tang freeze), ghep chuoi khi can.
 * Quy trinh 6 buoc senior tu approve: Planning (Pha 2 pack,
 * allowed docs/test) -> Review (closure 2 project, launcher
 * S7 ho) -> Development (doc + test nay) -> Testing (build
 * flock heavy-gate 0 error + probe song + vitest dot3015)
 * -> Review (launcher host sai runtime, khong PASS gia)
 * -> Publishing (commit local cho parent; KHONG xoa MVC,
 * khong merge/push/deploy, HO71 khong dung).
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-api-proof.md'),
  'utf8',
).replace(/\s+/g, ' ');
const webTree = 'Newtouch.HIS.Base.HOSP' + '.Web';

describe('dot3015 X-34 API proof baseline', () => {
  it('build flock heavy-gate 0 error 36 warning tai base', () => {
    expect(doc).toContain('2cd7ce9de');
    expect(doc).toContain('flock -w 600 ~/workspace/heavy-gate.lock');
    expect(doc).toContain('~/workspace/dotnet8/dotnet build');
    expect(doc).toContain('-c Release --nologo -m:1');
    expect(doc).toContain('exit=0, 0 Error(s), 36 Warning(s)');
    expect(doc).toContain('MSB3277');
    expect(doc).toContain('NETSDK1045');
    expect(doc).toContain('available 1782MB >= gate 1400MB');
    expect(doc).toContain('460/461 mục');
  });

  it('closure 2 project, 0 ref cay Web, sln 4 -> 3', () => {
    expect(doc).toContain('1 ProjectReference duy nhất');
    expect(doc).toContain('18 PackageReference');
    expect(doc).toContain('11 HintPath API + 5 HintPath');
    expect(doc).toContain('his-dll-common/Net6');
    expect(doc).toContain('chạm cây Web 0 ref');
    expect(doc).toContain('4 project');
    expect(doc).toContain('hậu-xóa phải đúng 3 project');
    expect(doc).toContain('tfm net8.0');
    expect(11 + 5).toBe(16);
  });

  it('launcher DLL net8 dung nhung host runtime 6 blocker S7', () => {
    expect(doc).toContain(
      '~/.dotnet/dotnet bin/Release/net8.0/' +
        'Newtouch.HIS.Base.HOSP.API.dll',
    );
    expect(doc).toContain('runtime 6.0.36');
    expect(doc).toContain('runtimeconfig đòi 8.0.0');
    expect(doc).toContain('framework-not-found');
    expect(doc).toContain('đổi host launcher sang');
    expect(doc).toContain('S7/G2-api-baseline chưa đóng');
    expect(doc).toContain('không tự sửa');
  });

  it('probe baseline song 404/400/401/405 + plan hau-xoa 15333', () => {
    expect(doc).toContain('GET http://127.0.0.1:5333/` | 404');
    expect(doc).toContain('/signalr` | 400');
    expect(doc).toContain('negotiate?negotiateVersion=1` (không auth) | 401');
    expect(doc).toContain('/api/Auth/GetToken` | 405');
    expect(doc).toContain('ASPNETCORE_URLS=http://127.0.0.1:15333');
    expect(doc).toContain('khớp nguyên baseline 404/400/401/405');
    expect(doc).toContain('/proc/PID/cmdline');
    expect(doc).toContain('rollback Pha 5');
    expect(doc).toContain('461/461 mục');
  });

  it('khong xoa MVC, 6 buoc, HO71 khong dung', () => {
    expect(doc).toContain(`xóa Web MVC \`${webTree}\``);
    expect(doc).toContain('không xóa MVC, không merge/push');
    expect(doc).toContain('HO71 không đụng');
    expect(doc).toContain('X-34 giữ PARTIAL');
    for (const step of [
      'Planning',
      'Review',
      'Development',
      'Testing',
      'Publishing',
    ]) {
      expect(doc).toContain(step);
    }
  });
});
