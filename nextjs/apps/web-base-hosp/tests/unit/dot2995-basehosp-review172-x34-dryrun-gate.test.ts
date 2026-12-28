import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2995 review172 slice5 X-34 dry-run gate, base 3211aeb54,
 * ma tran 460/461 muc chi con X-34 PARTIAL, vong 172.
 * Quy trinh 6 buoc: Planning (r171 web-checker da live PASS SSO
 * tile HOSP popup Next 3533 + UALogin live, nhung blocker 2 cua
 * dry-run van ghi "con parent live-verify tile SSO, chua verify
 * thi chua xoa" = stale; FAIL-on-base: test nay do o assert
 * khong-con-stale) -> Review (senior tu approve: chi cap nhat
 * wording blocker/checklist/risk/header khop bang chung live
 * r171, blocker 2 chuyen sang REPOINT con lai that mobile
 * dotNetPort + nginx comment; giu blocker 4/plan 24/freeze 153/
 * allowlist/HO71/API guard/arg la exit 2; KHONG xoa MVC, khong
 * sua docs inventory/freeze manifest/parent-verify/middleware)
 * -> Development (script + test nay) -> Testing (dry-run
 * --check exit 0 drift 0, arg la exit 2, targeted vitest
 * dot2978+dot2984+dot2995, eslint) -> Review (khong con cau
 * stale UALogin/tile chua verify; residual production URL/menu
 * DB/freeze giu nguyen) -> Publishing (commit local cho parent;
 * khong merge/push/deploy/login/build, HO71 chi guard string).
 * File nay co y khong chua literal ten cay goc de khong tu tang
 * freeze count 153.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');

interface DryRun {
  legacyUaLoginWired: number;
  ssoHostRepointed: number;
  ssoTileRepointed: number;
  drift: string[];
  missing: string[];
  blockers: string[];
  planActionCounts: Record<string, number>;
  planGuardViolations: number;
  freezeManifestEntries: number;
  freezeManifestMatches: boolean;
  freezeParityRead: number;
  freezeCommentOnly: number;
}

describe('dot2995 X-34 dry-run gate r172: blocker UALogin/tile khong con stale', () => {
  it('script ghi dot-2995 r172 + live PASS r171, bo cau chua-verify stale', () => {
    expect(script).toContain('dot-2995 r172');
    expect(script).toContain('live PASS r171');
    expect(script).not.toContain('còn parent live-verify tile SSO');
    expect(script).not.toContain('chưa verify thì chưa xóa');
    expect(script).not.toContain('chưa live-verify tile/host');
    expect(script).not.toContain('chưa verify mà xóa');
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

  it('dry-run --check exit 0 drift 0, freeze 153 khop, blocker dung hien trang', () => {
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
    expect(inv.freezeManifestEntries).toBe(153);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(inv.freezeParityRead + inv.freezeCommentOnly).toBe(153);
    expect(inv.blockers).toHaveLength(4);
    expect(inv.blockers[0]).toContain('460/461');
    // UALogin/tile da dong bang live PASS r171, khong con stale.
    expect(inv.blockers[1]).toContain('/Login/UALogin');
    expect(inv.blockers[1]).toContain('đã wired');
    expect(inv.blockers[1]).toContain('đã repoint Next 3533');
    expect(inv.blockers[1]).toContain('live PASS r171');
    expect(inv.blockers[1]).not.toContain('chưa verify');
    // Blocker REPOINT con lai that: mobile + nginx.
    expect(inv.blockers[1]).toContain('mobile');
    expect(inv.blockers[1]).toContain('nginx');
    expect(inv.blockers[2]).toContain('freeze');
    expect(inv.blockers[3]).toContain('menu DB');
  }, 180_000);
});
