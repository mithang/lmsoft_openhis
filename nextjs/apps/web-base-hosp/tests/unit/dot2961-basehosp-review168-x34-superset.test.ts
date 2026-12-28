import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2961 review168 slice2 X-34: hop nhat superset script
 * x34-deletion-dry-run.mjs + freeze-manifest tai base
 * cc463fc53, ma tran 460/461 muc chi con X-34, vong 168.
 * Quy trinh 6 buoc: Planning (union theirs r167 lay nguyen
 * script dot-2958, de mat phan dot-2954 DELETE detail +
 * dot-2956 KEEP/FREEZE/API_PROOF_PLAN/--keep lam do test
 * dot2954/2955/2956 phan script; manifest identical moi
 * ban) -> Review (senior tu approve: 3-way hop nhat ca ba
 * phan, giu guard allowlist/HO71/API fail-closed + arg la
 * exit 2 + blocker 460/461 cua dot-2958, khong doi gia tri
 * so chot nao, khong xoa MVC) -> Development (script
 * superset + test nay) -> Testing (dry-run --json --check
 * + --keep + arg la, targeted vitest dot2954/2955/2956/
 * 2958/2961, eslint) -> Review -> Publishing (commit local
 * cho parent; khong merge/push/login/build, HO71 khong
 * dung). X-34 giu PARTIAL, khong tu promote. File nay co y
 * khong chua literal ten cay goc de khong tu tang freeze
 * count 152 tai r168; r169 dot-2969 cap nhat ky vong
 * 153/19 vi slice anh em dot-2962 them 1 comment-only.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');
const manifest = JSON.parse(
  readFileSync(join(appRoot, 'docs', 'x34-freeze-manifest.json'), 'utf8'),
) as {
  base: string;
  sha256: string;
  entries: { cls: string }[];
};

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
  deletePlanEntries: number;
  deleteTreeBytes: number;
  deleteTreeCshtml: number;
  deleteTargetsApiNextRefs: number;
  keepFreezeEntryCount: number;
  keepFreezeMissing: number;
  apiProofSteps: number;
  apiProofPlan: { step: string; command: string; expect: string }[];
  planActionCounts: Record<string, number>;
  planGuardViolations: number;
  planGuardViolationList: string[];
  deletionPlan: PlanEntry[];
  deletionPlanMissing: number;
  freezeManifestEntries: number;
  freezeManifestMatches: boolean;
  freezeParityRead: number;
  freezeCommentOnly: number;
  blockers: string[];
  drift: string[];
  missing: string[];
}

let cached: DryRun | undefined;
function dryRun(): DryRun {
  if (!cached) {
    const out = execFileSync('node', [scriptPath, '--json', '--check'], {
      encoding: 'utf8',
      timeout: 180_000,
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

describe('dot2961 X-34 superset script + manifest r168', () => {
  it('script read-only, du marker ca ba phan r167 + r168', () => {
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
    for (const marker of [
      'dot-2954 r167',
      'dot-2956 r167',
      'dot-2958 r167',
      'dot-2961 r168',
      'API_PROOF_PLAN',
      "'--keep'",
      'validateDeletionPlan',
    ]) {
      expect(script, marker).toContain(marker);
    }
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

  it('guard allowlist/HO71/API/path thoat repo van fail-closed', async () => {
    const mod = await loadModule();
    expect(mod.validateDeletionPlan()).toEqual([]);
    const bad = (action: string, file: string) =>
      mod.validateDeletionPlan([...mod.DELETION_PLAN, { action, file }]);
    const apiTree =
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Program.cs';
    expect(bad('DELETE', apiTree).join('\n')).toContain('cây được bảo vệ');
    expect(bad('REPOINT', apiTree).join('\n')).toContain('cây được bảo vệ');
    expect(bad('DELETE', 'HO71/secret.txt').join('\n')).toContain('HO71');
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

  it('dry-run superset: DELETE detail + KEEP/FREEZE + guard, drift 0', () => {
    const inv = dryRun();
    // Phan dot-2954 tro lai.
    expect(inv.webFiles).toBe(309);
    expect(inv.deletePlanEntries).toBe(8);
    expect(inv.deleteTreeBytes).toBe(2_218_834);
    expect(inv.deleteTreeCshtml).toBe(184);
    expect(inv.deleteTargetsApiNextRefs).toBe(0);
    // Phan dot-2956 tro lai.
    expect(inv.keepFreezeEntryCount).toBe(9);
    expect(inv.keepFreezeMissing).toBe(0);
    expect(inv.apiProofSteps).toBe(6);
    expect(inv.apiProofPlan).toHaveLength(6);
    // Phan dot-2958 giu nguyen.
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
    expect(inv.blockers).toHaveLength(4);
    expect(inv.blockers[0]).toContain('đã 460/461');
    expect(inv.blockers[0]).toContain('chỉ X-34');
    expect(inv.blockers.join('\n')).toContain('461/461');
  }, 180_000);

  it('freeze-manifest 153 entry khop script (r169 dot-2969)', () => {
    const inv = dryRun();
    expect(manifest.entries).toHaveLength(153);
    expect(
      manifest.entries.filter((e) => e.cls === 'parity-read'),
    ).toHaveLength(134);
    expect(
      manifest.entries.filter((e) => e.cls === 'comment-only'),
    ).toHaveLength(19);
    expect(script).toContain(manifest.sha256);
    expect(inv.freezeManifestEntries).toBe(153);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(inv.freezeParityRead).toBe(134);
    expect(inv.freezeCommentOnly).toBe(19);
  }, 180_000);

  it('--keep chay duoc (khong bi arg guard chan), in proof 6 buoc', () => {
    const res = spawnSync('node', [scriptPath, '--keep', '--check'], {
      encoding: 'utf8',
      timeout: 180_000,
    });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('KEEP/FREEZE từng entry');
    expect(res.stdout).toContain('PROOF 1.');
    expect(res.stdout).toContain('PROOF 6.');
    expect(res.stdout).toContain('KHÔNG xóa/build gì');
  }, 180_000);
});
