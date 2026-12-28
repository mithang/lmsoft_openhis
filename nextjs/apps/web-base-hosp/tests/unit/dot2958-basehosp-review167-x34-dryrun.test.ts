import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2958 review167 slice6 X-34: dry-run deletion an toan tai
 * 839c75502, ma tran 460/461 chi con X-34 PARTIAL. Quy trinh 6
 * buoc: Planning (chay dry-run read-only, doi chieu output voi
 * inventory DELETE/REPOINT/DB/KEEP/FREEZE) -> Review (senior tu
 * approve: script chi doc nhung thieu guard allowlist cho plan
 * va arg la bi lang le bo qua; bo sung guard fail-closed,
 * khong doi so chot, khong xoa MVC) -> Development (allowlist
 * chinh-xac + validateDeletionPlan + arg allowlist exit 2 +
 * read tu choi path thoat repo + blocker het stale) ->
 * Testing (test nay + dot2947/dot2936, eslint targeted) ->
 * Review -> Publishing (commit local cho parent; TUYET DOI
 * khong xoa Web MVC, khong merge/push/deploy/login/build).
 * X-34 giu PARTIAL, khong tu promote. File nay co y khong chua
 * literal ten cay goc de khong tu tang freeze count 152.
 * dot-2980 r170: ky vong freeze cap nhat 153/19/114 (entry
 * comment-only dot2962, manifest regen r169); so 152/18/113
 * trong header la lich su vong goc.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);

interface PlanEntry {
  action: string;
  file: string;
  present?: boolean;
}

interface DryRunModule {
  DELETION_PLAN: PlanEntry[];
  validateDeletionPlan: (plan?: PlanEntry[]) => string[];
}

interface DryRun {
  webFiles: number;
  apiFiles: number;
  infraFiles: number;
  baseWebFiles: number;
  freezeParityRead: number;
  freezeCommentOnly: number;
  freezeManifestMatches: boolean;
  planActionCounts: Record<string, number>;
  planGuardViolations: number;
  planGuardViolationList: string[];
  deletionPlan: PlanEntry[];
  deletionPlanMissing: number;
  blockers: string[];
  drift: string[];
  missing: string[];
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

async function loadModule(): Promise<DryRunModule> {
  return (await import(
    pathToFileURL(scriptPath).href
  )) as unknown as DryRunModule;
}

describe('dot2958 X-34 dry-run guard r167', () => {
  it('script read-only: khong API ghi/xoa/mang, exec duy nhat git ls-files', () => {
    for (const banned of [
      'writeFileSync',
      'appendFileSync',
      'unlinkSync',
      'rmSync',
      'renameSync',
      'mkdirSync',
      'createWriteStream',
      'fetch(',
      'execSync(',
      'spawnSync(',
      'spawn(',
    ]) {
      expect(script, banned).not.toContain(banned);
    }
    expect(script.match(/execFileSync\(/g)).toHaveLength(1);
    expect(script).toContain("execFileSync('git', ['ls-files'");
    expect(script).toContain('dot-2958 r167');
  });

  it('arg la fail-closed exit 2, khong lang le dry-run', () => {
    for (const arg of ['--delete', '--apply', '--force']) {
      const res = spawnSync('node', [scriptPath, arg], {
        encoding: 'utf8',
        timeout: 30_000,
      });
      expect(res.status, arg).toBe(2);
      expect(res.stderr).toContain('không có chế độ xóa');
      expect(res.stdout).toBe('');
    }
  });

  it('guard: plan hien tai sach, entry xau deu bi bat', async () => {
    const mod = await loadModule();
    expect(mod.validateDeletionPlan()).toEqual([]);
    const bad = (action: string, file: string) =>
      mod.validateDeletionPlan([...mod.DELETION_PLAN, { action, file }]);
    const apiTree =
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Program.cs';
    expect(bad('DELETE', apiTree).join('\n')).toContain('cây được bảo vệ');
    expect(bad('REPOINT', apiTree).join('\n')).toContain('cây được bảo vệ');
    expect(bad('DB-REPOINT', apiTree).join('\n')).toContain(
      'ngoài allowlist',
    );
    expect(bad('DELETE', 'HO71/secret.txt').join('\n')).toContain('HO71');
    expect(bad('DELETE', 'wt-ho71/x.txt').join('\n')).toContain('HO71');
    expect(bad('REPOINT', 'etc/passwd').join('\n')).toContain(
      'ngoài allowlist',
    );
    expect(bad('DELETE', '../outside.txt').join('\n')).toContain(
      'path thoát repo',
    );
    expect(bad('DELETE', '/etc/passwd').join('\n')).toContain(
      'path thoát repo',
    );
    expect(bad('WIPE', 'docker-compose.yml').join('\n')).toContain(
      'action lạ',
    );
    expect(
      mod.validateDeletionPlan(mod.DELETION_PLAN.slice(1)).join('\n'),
    ).toContain('số entry DELETE');
  });

  it('output khop inventory hau-xoa dot-3024: plan 24 entry, guard 0, drift 0', () => {
    const inv = dryRun();
    expect(inv.webFiles).toBe(0); // dot-3024 hau-xoa
    expect(inv.apiFiles).toBe(38);
    expect(inv.infraFiles).toBe(348);
    expect(inv.baseWebFiles).toBe(138);
    expect(inv.freezeParityRead).toBe(39);
    expect(inv.freezeCommentOnly).toBe(76);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(inv.planActionCounts).toEqual({
      DELETE: 8,
      REPOINT: 4,
      'DB-REPOINT': 2,
      'DB-KEEP': 1,
      KEEP: 7,
      FREEZE: 2,
    });
    expect(inv.deletionPlan).toHaveLength(24);
    expect(inv.deletionPlanMissing).toBe(0);
    expect(inv.planGuardViolations).toBe(0);
    expect(inv.planGuardViolationList).toEqual([]);
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
    expect(inv.blockers).toHaveLength(1); // dot-3024 hau-xoa
    expect(inv.blockers[0]).toContain('hau-xoa');
    expect(inv.blockers[0]).toContain('Web absent');
    expect(inv.blockers.join('\n')).toContain('461/461');
  }, 120_000);

  it('docs ghi r167/dot-2958 guard, khong tu promote X-34', () => {
    expect(doc).toContain('dot-2958');
    expect(doc).toContain('839c75502');
    expect(doc).toContain('460/461');
    expect(doc).toContain('planGuardViolations=0');
    expect(doc).toContain('HO71');
    expect(doc).toContain('KHÔNG xóa gì');
    expect(doc).toContain('không tự promote');
  });
});
