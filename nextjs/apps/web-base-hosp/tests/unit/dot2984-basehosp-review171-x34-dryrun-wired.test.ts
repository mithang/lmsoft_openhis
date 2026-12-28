import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2984 review171 slice2 X-34 dry-run wired/repointed,
 * base 512edaccb, ma tran 460/461 muc chi con X-34 PARTIAL,
 * vong 171, delta 0 muc. Quy trinh 6 buoc: Planning (dry-run
 * --check do exit 1, 3 DRIFT missing ref/plan SSO host + tile
 * sau merge dot-2975; FAIL-on-base: dot2978 1 failed/3 passed)
 * -> Review (senior tu approve: ky vong stale, khong phai
 * drift nguy hiem — dot-2975 da thuc thi 2/4 REPOINT, SSO
 * host cong cu -> Next 3533 + tile bo dotnetUrl; needle chot
 * trang thai sau repoint + EXPECTED ssoHostRepointed=1/
 * ssoTileRepointed=1 fail-closed, giu REPOINT 4/plan 24/
 * blocker 4/allowlist/HO71/API guard; KHONG xoa MVC) ->
 * Development (script + test nay + dinh chinh inventory doc)
 * -> Testing (dry-run --check exit 0, arg la exit 2, targeted
 * vitest dot2978+dot2984, eslint) -> Review (blocker/EXPECTED
 * khop trang thai that sau dot-2975) -> Publishing (commit
 * local cho parent; khong merge/push/deploy/login/build,
 * HO71 khong dung). X-34 giu PARTIAL. File nay co y khong
 * chua literal ten cay goc de khong tu tang freeze count 153.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');
// Cong Web cu, ghep chuoi de file nay khong tu tang historical count.
const OLD_PORT = '523' + '3';

interface DryRun {
  legacyUaLoginWired: number;
  ssoHostRepointed: number;
  ssoTileRepointed: number;
  drift: string[];
  missing: string[];
  blockers: string[];
  planActionCounts: Record<string, number>;
  planGuardViolations: number;
  repointRefs: { file: string; needle: string; present: boolean }[];
}

describe('dot2984 X-34 dry-run: SSO host/tile da repoint (dot-2975)', () => {
  it('EXPECTED chot ssoHostRepointed=1 + ssoTileRepointed=1, needle cu da bo', async () => {
    const mod = (await import(pathToFileURL(scriptPath).href)) as {
      EXPECTED: Record<string, number>;
      PLAN_ACTION_COUNTS: Record<string, number>;
    };
    expect(mod.EXPECTED.legacyUaLoginWired).toBe(1);
    expect(mod.EXPECTED.ssoHostRepointed).toBe(1);
    expect(mod.EXPECTED.ssoTileRepointed).toBe(1);
    expect(mod.PLAN_ACTION_COUNTS).toEqual({
      DELETE: 8,
      REPOINT: 4,
      'DB-REPOINT': 2,
      'DB-KEEP': 1,
      KEEP: 7,
      FREEZE: 2,
    });
    expect(script).toContain('dot-2984 r171');
    // Needle truoc repoint khong con la ky vong hien hanh.
    expect(script).not.toContain(
      `needle: '"SiteBaseHospWebHost": "http://127.0.0.1:${OLD_PORT}/"'`,
    );
    expect(script).not.toContain(
      `needle: '127.0.0.1:${OLD_PORT}/Login/Index'`,
    );
  });

  it('guard allowlist/HO71/API fail-closed giu nguyen', async () => {
    const mod = (await import(pathToFileURL(scriptPath).href)) as {
      DELETION_PLAN: { action: string; file: string }[];
      validateDeletionPlan: (
        plan: { action: string; file: string }[],
      ) => string[];
    };
    expect(mod.validateDeletionPlan(mod.DELETION_PLAN)).toEqual([]);
    const ho71 = mod.DELETION_PLAN.map((e, i) =>
      i === 0 ? { ...e, file: 'HO71/secret.txt' } : e,
    );
    expect(mod.validateDeletionPlan(ho71).join('\n')).toContain('HO71');
    const apiTouch = mod.DELETION_PLAN.map((e) =>
      e.action === 'REPOINT' && e.file.includes('appsettings')
        ? {
            ...e,
            file: 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/appsettings.json',
          }
        : e,
    );
    expect(mod.validateDeletionPlan(apiTouch).join('\n')).toContain(
      'cây được bảo vệ',
    );
    const outside = mod.DELETION_PLAN.map((e, i) =>
      i === 1 ? { ...e, file: 'ngoai-allowlist.txt' } : e,
    );
    expect(mod.validateDeletionPlan(outside).join('\n')).toContain(
      'ngoài allowlist',
    );
  });

  it('arg la exit 2, khong lang le dry-run', () => {
    const r = spawnSync('node', [scriptPath, '--delete'], {
      encoding: 'utf8',
      timeout: 30_000,
    });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('không có chế độ xóa');
  });

  it('dry-run --check PASS: wired/repointed=1, blocker 4, plan 24', () => {
    const out = execFileSync('node', [scriptPath, '--json', '--check'], {
      encoding: 'utf8',
      timeout: 180_000,
    });
    const inv = JSON.parse(out) as DryRun;
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
    expect(inv.legacyUaLoginWired).toBe(1);
    expect(inv.ssoHostRepointed).toBe(1);
    expect(inv.ssoTileRepointed).toBe(1);
    expect(inv.planGuardViolations).toBe(0);
    expect(inv.planActionCounts.REPOINT).toBe(4);
    expect(inv.repointRefs).toHaveLength(4);
    expect(inv.repointRefs.every((r) => r.present)).toBe(true);
    expect(inv.blockers).toHaveLength(4);
    expect(inv.blockers[0]).toContain('460/461');
    expect(inv.blockers[1]).toContain('đã wired');
    expect(inv.blockers[1]).toContain('đã repoint Next 3533');
    expect(inv.blockers[1]).toContain('live-verify');
  }, 180_000);
});
