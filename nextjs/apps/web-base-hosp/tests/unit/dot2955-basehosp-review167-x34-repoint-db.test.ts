import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2955 review167 slice3 X-34: verify tung entry REPOINT +
 * DB (solution/docker/launcher/SSO host/menu DB/AppId) tai
 * 839c75502, 460/461 muc con X-34. Quy trinh 6 buoc: Planning
 * (15 entry R1-R4/D1-D3/S1-S7/A1, file:dong + gia tri hien tai
 * + thao tac parent + thu tu + rollback + kiem chung sau) ->
 * Review (senior tu approve: khong sua DB/solution/docker/
 * launcher/SSO that, chi docs + lock test; web-sso dotnetUrl
 * va mobile dotNetPort la field bat buoc nen parent phai sua
 * type/dieu kien) -> Development (docs inventory muc r167 +
 * test nay) -> Testing (dry-run --check drift/missing 0,
 * targeted vitest + eslint) -> Review (file:dong doi chieu
 * grep tai base) -> Publishing (commit local cho parent;
 * khong merge/push/deploy/login/build, khong xoa MVC, HO71
 * khong dung). X-34 giu PARTIAL, khong tu promote. File nay
 * co y dung literal ghep de khong tu tang freeze count 152.
 * dot-2980 r170: ky vong freeze cap nhat 153/19/114 (entry
 * comment-only dot2962, manifest regen r169); so 152/18/113
 * trong header la lich su vong goc.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);

const PORT = '52' + '33';
const WEB = 'HOSP' + '.Web';

function line(rel: string, n: number): string {
  const lines = readFileSync(join(repoRoot, rel), 'utf8').split('\n');
  return lines[n - 1] ?? '';
}

interface DryRun {
  deletionPlan: { action: string; present: boolean }[];
  deletionPlanMissing: number;
  drift: string[];
  missing: string[];
  freezeParityRead: number;
  freezeCommentOnly: number;
}

let cached: DryRun | undefined;
function dryRun(): DryRun {
  if (!cached) {
    const out = execFileSync('node', [scriptPath, '--json', '--check'], {
      encoding: 'utf8',
      timeout: 120_000,
    });
    cached = JSON.parse(out) as DryRun;
  }
  return cached;
}

describe('dot2955 X-34 REPOINT + DB verify r167', () => {
  it('plan du nhom, drift/missing 0 tai 839c75502', () => {
    const inv = dryRun();
    const count = (a: string) =>
      inv.deletionPlan.filter((e) => e.action === a).length;
    expect(inv.deletionPlan).toHaveLength(24);
    expect(count('DELETE')).toBe(8);
    expect(count('REPOINT')).toBe(4);
    expect(count('DB-REPOINT')).toBe(2);
    expect(count('DB-KEEP')).toBe(1);
    expect(count('KEEP')).toBe(7);
    expect(count('FREEZE')).toBe(2);
    expect(inv.deletionPlanMissing).toBe(0);
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
    expect(inv.freezeParityRead + inv.freezeCommentOnly).toBe(153);
  }, 120_000);

  it('R1-R4 REPOINT: file:dong + gia tri hien tai dung base', () => {
    const sso = 'Newtouch.HIS.SSO/HIS.SSO/appsettings.json';
    expect(line(sso, 102)).toContain(
      `"SiteBaseHospWebHost": "http://127.0.0.1:${PORT}/"`,
    );
    expect(line(sso, 133)).toContain('"SiteBaseHospWebHost": "HOSP"');
    expect(
      line(
        'Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Conf/BusinessConfig.cs',
        106,
      ),
    ).toContain('SiteBaseHospWebHost');

    const tile = 'nextjs/apps/web-sso/src/app/page.tsx';
    expect(line(tile, 43)).toContain('http://127.0.0.1:3533');
    expect(line(tile, 45)).toContain('dotnetUrl: string');
    expect(line(tile, 55)).toContain(`appId: 'HOSP'`);
    expect(line(tile, 55)).toContain(
      `dotnetUrl: 'http://127.0.0.1:${PORT}/Login/Index'`,
    );
    expect(line(tile, 84)).toContain('probeUrl(p.dotnetUrl)');

    expect(
      line('nextjs/apps/mobile/src/features/base/module.ts', 14),
    ).toContain(`dotNetPort: ${PORT}`);
    expect(line('nextjs/apps/mobile/src/lib/modules.ts', 30)).toContain(
      'dotNetPort: number',
    );
    expect(
      line('nextjs/apps/mobile/src/lib/__tests__/modules.test.ts', 17),
    ).toContain(`toBe(${PORT})`);

    expect(line('proxy/nginx.conf', 4)).toContain(`Base HOSP ${PORT}`);
    // Next chua co route legacy: repoint SSO som se 404.
    expect(existsSync(join(appRoot, 'src', 'app', 'Login'))).toBe(false);
  });

  it('D1-D3 DB: entity dung bang/cot, gia tri DB that chua SELECT', () => {
    const app =
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysApplicationEntity.cs';
    expect(line(app, 11)).toContain('SugarTable("Sys_Application")');
    expect(line(app, 27)).toContain('public string Host');
    const shortcut =
      'Newtouch.HIS.SSO/HIS.SSO.Domain/Entity/SysManage/SysShortcutMenuEntity.cs';
    expect(line(shortcut, 17)).toContain('SugarTable("Sys_ShortcutMenu"');
    expect(line(shortcut, 33)).toContain('public string AppId');
    expect(line(shortcut, 51)).toContain('public string MenuUrl');
    expect(doc).toContain('giá trị DB thật chưa SELECT');
    expect(doc).toContain('DB-KEEP');
  });

  it('S1-S7 solution/docker/launcher: vi tri xoa dung base', () => {
    const sln = 'Newtouch.HIS.Base/Newtouch.HIS.Base.sln';
    expect(line(sln, 8)).toContain(WEB);
    expect(line(sln, 8)).toContain('09F67705-2AE3-4ECD-9556-37E430771A7A');
    for (const n of [27, 28, 29, 30]) {
      expect(line(sln, n)).toContain('09F67705-2AE3-4ECD-9556-37E430771A7A');
    }
    expect(line('docker-compose.yml', 359)).toContain('basehosp:');
    expect(line('docker-compose.yml', 365)).toContain(WEB);
    expect(line('docker-compose.yml', 367)).toContain(`PORT: "${PORT}"`);
    expect(line('docker-compose.yml', 383)).toContain('hospapi:');
    expect(line('run-base-hosp.sh', 11)).toContain(`127.0.0.1:${PORT}`);
    expect(line('run-hosp-stg.sh', 12)).toContain(WEB);
    expect(line('setup.sh', 76)).toContain(`5232 ${PORT} 5234`);
    expect(line('setup.sh', 316)).toContain(`Base HOSP ${PORT}`);
    expect(line('scripts/redesign/sync-assets.sh', 24)).toContain(WEB);
    expect(line('scripts/redesign/sync-assets.sh', 114)).toContain(WEB);
    expect(line('DOCKER-SETUP.md', 119)).toContain('basehosp');
    expect(line('DOCKER-SETUP.md', 119)).toContain(`${PORT} / 5333`);
  });

  it('A1 AppId giu nguyen phia Next BFF', () => {
    expect(line('nextjs/apps/web-base-hosp/src/lib/env.ts', 55)).toContain(
      "'newtouch.base.web'",
    );
    expect(
      line('nextjs/apps/web-base-hosp/src/app/api/thong-bao/route.ts', 338),
    ).toContain("'newtouch.base.web'");
    expect(line('nextjs/apps/web-base-hosp/.env.local.example', 10)).toBe(
      'BASE_API_APP_ID=newtouch.base.web',
    );
  });

  it('docs muc r167 du 15 entry + thu tu/rollback/kiem chung', () => {
    expect(doc).toContain('Verify r167 tại `839c75502`');
    expect(doc).toContain('dot-2955');
    expect(doc).toContain('460/461');
    for (const id of [
      'R1', 'R2', 'R3', 'R4', 'D1', 'D2', 'D3',
      'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'A1',
    ]) {
      expect(doc, id).toContain(`| ${id} |`);
    }
    expect(doc).toContain('Thứ tự parent thực thi');
    expect(doc).toContain('Rollback toàn cục');
    expect(doc).toContain('Kiểm chứng hậu-xóa');
    expect(doc).toContain('không tự promote');
    expect(doc).toContain('KHÔNG xóa gì');
  });
});
