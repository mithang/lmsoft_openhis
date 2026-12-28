import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2936 review165 slice3 X-34: deletion inventory dry-run
 * verify tại 4144ac0a8 + dong bao runtime/config API-only.
 * Quy trinh 6 buoc: Planning (kiem manifest/checklist/duong
 * dan Web MVC/solution/docker/launcher/SSO/menu, parity test
 * freeze) -> Review (senior tu approve: bo sung dong bao
 * runtime/config ngoai closure build r164, khong build/xoa/
 * login trong slice) -> Development (dry-run them so chot
 * r165 + docs/x34-deletion-inventory.md) -> Testing (test
 * nay + dot2929/dot2918/dot2910/dot2903) -> Review ->
 * Publishing (commit local cho parent; KHONG xoa MVC, khong
 * merge/push/deploy/login). X-34 giu PARTIAL, khong tu
 * promote. File nay co y khong chua literal ten cay goc/cam
 * hai cham de khong tu tang freeze count 152.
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

interface DryRun {
  webFiles: number;
  apiFiles: number;
  freezeParityRead: number;
  freezeCommentOnly: number;
  freezeManifestMatches: boolean;
  apiClosureWebRefs: number;
  liveUnclassifiedRefs: number;
  apiRuntimeWebRefs: number;
  buildConfigFiles: number;
  dockerfileWebRefs: number;
  webOnlyConfigKeys: number;
  webOnlyConfigKeyList: string[];
  apiLauncherRefs: number;
  apiLauncherStaleNet6: number;
  composeHospApiIndependent: number;
  ssoHostKeyFiles: number;
  ssoHostKeyOccurrences: number;
  nextSrcWebTreeCodeRefs: number;
  nextSrcWebTreeCommentFiles: number;
  internalsVisibleToWeb: number;
  deletionPlan: { action: string; present: boolean }[];
  deletionPlanMissing: number;
  parentChecklist: string[];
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

describe('dot2936 X-34 deletion inventory verify r165', () => {
  it('script van read-only: khong API ghi/xoa, khong DB/mang', () => {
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
    expect(script).toContain('dot-2936 r165');
  });

  it('inventory + freeze khop tai base 4144ac0a8, drift 0', () => {
    const inv = dryRun();
    expect(inv.webFiles).toBe(309);
    expect(inv.apiFiles).toBe(38);
    expect(inv.freezeParityRead).toBe(134);
    expect(inv.freezeCommentOnly).toBe(19);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(inv.apiClosureWebRefs).toBe(0);
    expect(inv.liveUnclassifiedRefs).toBe(0);
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
  }, 120_000);

  it('runtime/config API-only: khong ref song nao cham cay Web', () => {
    const inv = dryRun();
    expect(inv.apiRuntimeWebRefs).toBe(0);
    expect(inv.buildConfigFiles).toBe(0);
    expect(inv.dockerfileWebRefs).toBe(0);
    expect(inv.internalsVisibleToWeb).toBe(0);
    expect(inv.nextSrcWebTreeCodeRefs).toBe(0);
    expect(inv.nextSrcWebTreeCommentFiles).toBeGreaterThan(0);
  }, 120_000);

  it('launcher/compose/SSO/config: API dung rieng, stale net6.0 bi danh dau', () => {
    const inv = dryRun();
    expect(inv.apiLauncherRefs).toBe(1);
    expect(inv.apiLauncherStaleNet6).toBe(1);
    expect(inv.composeHospApiIndependent).toBe(1);
    expect(inv.ssoHostKeyFiles).toBe(1);
    expect(inv.ssoHostKeyOccurrences).toBe(2);
    expect(inv.webOnlyConfigKeys).toBe(2);
    expect(inv.webOnlyConfigKeyList).toEqual([
      'EnableMultipleLoginLimit',
      'MultipleLoginLimit_Count',
    ]);
  }, 120_000);

  it('plan 24 entry + checklist 8 + blocker 4 con nguyen', () => {
    const inv = dryRun();
    expect(inv.deletionPlan).toHaveLength(24);
    expect(inv.deletionPlanMissing).toBe(0);
    expect(inv.parentChecklist).toHaveLength(8);
    expect(inv.blockers).toHaveLength(4);
    expect(inv.blockers.join('\n')).toContain('461/461');
  }, 120_000);

  it('docs ghi r165/dot-2936, khong tu promote X-34', () => {
    expect(doc).toContain('dot-2936');
    expect(doc).toContain('4144ac0a8');
    expect(doc).toContain('runtime/config API-only');
    expect(doc).toContain('apiLauncherStaleNet6=1');
    expect(doc).toContain('KHÔNG xóa gì');
    expect(doc).toContain('không tự promote');
  });
});
