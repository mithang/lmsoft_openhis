import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2978 review170 slice6 X-34 gate verify pack residual,
 * base cdfde5052, ma tran 460/461 muc chi con X-34 PARTIAL,
 * vong 170, delta 0 muc. Quy trinh 6 buoc: Planning (dry-run
 * --check xanh nhung BLOCKER UALogin stale: route da wired
 * r168 dot-2962 + audit r169 dot-2967, bo do cu tim literal
 * trong file legacy nen khong bao gio tat; pack Pha 2 dung
 * SDK 6 build net8.0 + gate build toan sln trai API proof)
 * -> Review (senior tu approve: do wiring may-doc 4 dau,
 * chot EXPECTED legacyUaLoginWired=1, blocker doi thanh
 * live-verify tile sau repoint, giu blocker 4/plan 24/
 * freeze 153; pack sua dotnet8 + sln list + probe hieu
 * chuan; KHONG xoa MVC/file nao) -> Development (script +
 * 3 docs x34 + test nay, tranh counts docs) -> Testing
 * (dry-run --check exit 0, targeted vitest, eslint) ->
 * Review (blocker/EXPECTED/docs khop wiring that) ->
 * Publishing (commit local cho parent; khong merge/push/
 * deploy/login/build, HO71 khong dung). X-34 giu PARTIAL.
 * File nay co y khong chua literal ten cay goc de khong tu
 * tang freeze count 153.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');
const inventory = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);
const pack = readFileSync(
  join(appRoot, 'docs', 'x34-parent-verify-pack.md'),
  'utf8',
);
const ssoMenu = readFileSync(
  join(appRoot, 'docs', 'x34-sso-menu-repoint.md'),
  'utf8',
);

interface DryRun {
  legacyUaLoginWired: number;
  drift: string[];
  missing: string[];
  blockers: string[];
}

describe('dot2978 X-34 gate: blocker UALogin stale + pack Pha 2', () => {
  it('EXPECTED chot legacyUaLoginWired=1, bo do literal cu da bo', async () => {
    const mod = (await import(pathToFileURL(scriptPath).href)) as {
      EXPECTED: Record<string, number>;
    };
    expect(mod.EXPECTED.legacyUaLoginWired).toBe(1);
    expect(script).toContain('dot-2978 r170');
    expect(script).toContain("legacyLogin === 'ualogin'");
    expect(script).not.toContain("legacy.includes(\"'/Login/UALogin'\")");
  });

  it('dry-run --check PASS: wired=1, blocker 4, khong con chua-co-route', () => {
    const out = execFileSync('node', [scriptPath, '--json', '--check'], {
      encoding: 'utf8',
      timeout: 180_000,
    });
    const inv = JSON.parse(out) as DryRun;
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
    expect(inv.legacyUaLoginWired).toBe(1);
    expect(inv.blockers).toHaveLength(4);
    expect(inv.blockers[0]).toContain('460/461');
    expect(inv.blockers[1]).toContain('/Login/UALogin');
    expect(inv.blockers[1]).toContain('đã wired');
    expect(inv.blockers[1]).toContain('live-verify');
    expect(inv.blockers.join('\n')).not.toContain(
      'Next chưa có legacy route',
    );
  }, 180_000);

  it('pack Pha 2: SDK dotnet8 + sln list, khong gate build toan sln', () => {
    expect(pack).toContain('Đính chính r170 (dot-2978');
    expect(pack).toContain('~/workspace/dotnet8/dotnet build');
    expect(pack).toContain('NETSDK1045');
    expect(pack).toContain('sln Newtouch.HIS.Base/Newtouch.HIS.Base.sln list');
    expect(pack).toContain('probe 404/400/401/405');
    expect(pack).not.toContain('~/.dotnet/dotnet build');
    expect(pack).not.toContain('build Newtouch.HIS.Base/Newtouch.HIS.Base.sln');
    expect(pack).toContain('legacyUaLoginWired≠1');
  });

  it('inventory + sso-menu ghi dinh chinh r170, khong xoa gi', () => {
    expect(inventory).toContain('Đính chính r170 (dot-2978)');
    expect(inventory).toContain('legacyUaLoginWired=1');
    expect(inventory).toContain('KHÔNG xóa gì');
    expect(ssoMenu).toContain('Tiền điều kiện đã có');
    expect(ssoMenu).not.toContain('Tiền điều kiện chưa có');
  });
});
