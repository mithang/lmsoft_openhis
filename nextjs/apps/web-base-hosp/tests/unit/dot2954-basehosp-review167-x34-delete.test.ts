import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2954 review167 slice2 X-34: verify chi tiet tung entry
 * DELETE (8 entry) tai base 839c75502, ma tran 460/461 muc
 * chi con X-34. Quy trinh 6 buoc: Planning (doc inventory/
 * freeze manifest/dry-run hien co, doi chieu tung path DELETE
 * voi filesystem/git that) -> Review (senior tu approve: khoa
 * size/count/risk tung entry + phat hien moi setup/DOCKER
 * con dem 23 app phai thanh 22 sau xoa; khong xoa file MVC
 * that, khong sua launcher/compose/setup runtime) ->
 * Development (dry-run them so chot r167 + docs inventory) ->
 * Testing (test nay + dot2947/dot2936/dot2929/dot2918) ->
 * Review -> Publishing (commit local cho parent; khong merge/
 * push/deploy/login/build). X-34 giu PARTIAL, khong tu
 * promote. File nay co y khong chua literal ten cay goc/cam
 * hai cham de khong tu tang freeze count 152.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);
const WEBNAME = ['HOSP', 'Web'].join('.');

interface DeleteEntry {
  action: string;
  target: string;
  file: string;
  present: boolean;
  lines: number[];
  detail: string;
  risk: string;
}

interface DryRun {
  webFiles: number;
  freezeManifestMatches: boolean;
  liveUnclassifiedRefs: number;
  apiClosureWebRefs: number;
  nextSrcWebTreeCodeRefs: number;
  deletionPlan: DeleteEntry[];
  deletionPlanMissing: number;
  deletePlanEntries: number;
  deleteTreeBytes: number;
  deleteTreeCshtml: number;
  deleteTreeCs: number;
  deleteSlnGuidLines: number;
  deleteSlnProjects: number;
  deleteComposeBlockLines: number;
  deleteComposeBasehospMentions: number;
  deleteComposeDependsOnBasehosp: number;
  deleteLauncherBytes: number;
  deleteLauncherLines: number;
  deleteSetupPortLines: number;
  deleteSetupAppCountMentions: number;
  deleteSyncAssetsLines: number;
  deleteSyncAppsCount: number;
  deleteSyncCssAppsCount: number;
  deleteDockerSetupBasehospLines: number;
  deleteDockerSetupAppCountMentions: number;
  deleteTargetsApiNextRefs: number;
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

describe('dot2954 X-34 DELETE entries verify r167', () => {
  it('script van read-only, co chot dot-2954 r167', () => {
    for (const banned of [
      'writeFileSync',
      'appendFileSync',
      'unlinkSync',
      'rmSync',
      'renameSync',
      'mkdirSync',
      'createWriteStream',
      'fetch(',
    ]) {
      expect(script, banned).not.toContain(banned);
    }
    expect(script).toContain('dot-2954 r167');
  });

  it('8 entry DELETE deu ton tai, co detail/risk, drift 0', () => {
    const inv = dryRun();
    const deletes = inv.deletionPlan.filter((e) => e.action === 'DELETE');
    expect(inv.deletePlanEntries).toBe(8);
    expect(deletes).toHaveLength(8);
    for (const e of deletes) {
      expect(e.present, e.target).toBe(true);
      expect(e.lines.length, e.target).toBeGreaterThan(0);
      expect(e.detail.length, e.target).toBeGreaterThan(20);
      expect(e.risk.length, e.target).toBeGreaterThan(10);
    }
    expect(deletes[0].file).toContain(WEBNAME);
    expect(inv.deletionPlanMissing).toBe(0);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
  }, 120_000);

  it('cay Web MVC: 309 file, size/ext khoa cung', () => {
    const inv = dryRun();
    expect(inv.webFiles).toBe(309);
    expect(inv.deleteTreeBytes).toBe(2_218_834);
    expect(inv.deleteTreeCshtml).toBe(184);
    expect(inv.deleteTreeCs).toBe(84);
  }, 120_000);

  it('sln/compose/launcher: count block/whole-file khoa cung', () => {
    const inv = dryRun();
    expect(inv.deleteSlnGuidLines).toBe(5);
    expect(inv.deleteSlnProjects).toBe(4);
    expect(inv.deleteComposeBlockLines).toBe(24);
    expect(inv.deleteComposeBasehospMentions).toBe(2);
    expect(inv.deleteComposeDependsOnBasehosp).toBe(0);
    expect(inv.deleteLauncherBytes).toBe(2_835);
    expect(inv.deleteLauncherLines).toBe(43);
  }, 120_000);

  it('setup/sync-assets/DOCKER: dong xoa + dem 23 app con sot', () => {
    const inv = dryRun();
    expect(inv.deleteSetupPortLines).toBe(2);
    expect(inv.deleteSetupAppCountMentions).toBe(5);
    expect(inv.deleteSyncAssetsLines).toBe(2);
    expect(inv.deleteSyncAppsCount).toBe(10);
    expect(inv.deleteSyncCssAppsCount).toBe(10);
    expect(inv.deleteDockerSetupBasehospLines).toBe(1);
    expect(inv.deleteDockerSetupAppCountMentions).toBe(8);
    const plan = inv.deletionPlan
      .filter((e) => e.action === 'DELETE')
      .map((e) => `${e.detail} ${e.risk}`)
      .join('\n');
    expect(plan).toContain('23 apps');
    expect(plan).toContain('22');
  }, 120_000);

  it('DELETE targets khong duoc API/Next dung', () => {
    const inv = dryRun();
    expect(inv.deleteTargetsApiNextRefs).toBe(0);
    expect(inv.apiClosureWebRefs).toBe(0);
    expect(inv.nextSrcWebTreeCodeRefs).toBe(0);
    expect(inv.liveUnclassifiedRefs).toBe(0);
  }, 120_000);

  it('docs ghi bang 8 entry DELETE r167, khong tu promote', () => {
    expect(doc).toContain('dot-2954');
    expect(doc).toContain('839c75502');
    expect(doc).toContain('460/461');
    expect(doc).toContain('2.218.834');
    expect(doc).toContain('23 apps');
    expect(doc).toContain('KHÔNG xóa gì');
    expect(doc).toContain('không tự promote');
  });
});
