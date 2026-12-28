import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2956 review167 slice4 X-34: ma tran 460/461, chi X-34
 * PARTIAL. Quy trinh 6 buoc: Planning (verify tung entry KEEP
 * 7 + FREEZE 2, chuan bi API build/run proof sau xoa) -> Review
 * (senior tu approve: evidence may doc tung entry thay vi needle
 * ton tai; build Release duoi flock/RAM gate, run cong tam +
 * probe hieu chuan 5333, khong gate build toan sln vi Base.Web
 * net6.0 -> Infrastructure net8.0 mismatch co tu truoc) ->
 * Development (dry-run --keep + API_PROOF_PLAN + docs) ->
 * Testing (test nay + dot2947/dot2936/dot2929) -> Review ->
 * Publishing (commit local cho parent; TUYET DOI khong xoa MVC,
 * khong merge/push/deploy/restart 5333/login, HO71 khong dung,
 * 7 API tat giu nguyen). X-34 giu PARTIAL, khong tu promote.
 * File nay co y khong chua literal ten cay goc/cam hai cham de
 * khong tu tang freeze count 152.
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
  keepFreezeEntries: { action: string; target: string; present: boolean; evidence: string }[];
  keepFreezeEntryCount: number;
  keepFreezeMissing: number;
  apiFiles: number;
  apiControllers: number;
  apiHintPaths: number;
  apiPackages: number;
  infraFiles: number;
  infraHintPaths: number;
  infraPackages: number;
  infraConsumers: number;
  infraConsumersAfterDelete: number;
  infraConsumerList: string[];
  baseWebFiles: number;
  baseWebHintPaths: number;
  baseWebPackages: number;
  dllCommonNet6Dlls: number;
  dllCommonHintRefs: number;
  apiClosureProjects: number;
  apiClosureUniqueHintPaths: number;
  apiClosureWebRefs: number;
  freezeParityRead: number;
  freezeCommentOnly: number;
  freezeManifestEntries: number;
  freezeManifestMatches: boolean;
  freezeEntriesMissingFiles: number;
  freezeLiteralRefsMissing: number;
  slnProjects: number;
  slnProjectList: string[];
  slnTfmMismatchAfterDelete: number;
  apiProofSteps: number;
  apiProofPlan: { step: string; command: string; expect: string }[];
  liveUnclassifiedRefs: number;
  csprojLiveRefsToWeb: number;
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

describe('dot2956 X-34 KEEP/FREEZE tung entry + API proof r167', () => {
  it('script van read-only, co --keep + API_PROOF_PLAN', () => {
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
    expect(script).toContain('dot-2956 r167');
    expect(script).toContain('API_PROOF_PLAN');
    expect(script).toContain('--keep');
  });

  it('9 entry KEEP/FREEZE deu OK, missing 0, drift 0', () => {
    const inv = dryRun();
    expect(inv.keepFreezeEntryCount).toBe(9);
    expect(inv.keepFreezeMissing).toBe(0);
    expect(inv.keepFreezeEntries.filter((e) => e.action === 'KEEP')).toHaveLength(7);
    expect(inv.keepFreezeEntries.filter((e) => e.action === 'FREEZE')).toHaveLength(2);
    expect(inv.keepFreezeEntries.every((e) => e.present && e.evidence.length > 20)).toBe(true);
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
  }, 120_000);

  it('HOSP.API/Infrastructure/Base.Web graph dung, shared con consumer sau xoa', () => {
    const inv = dryRun();
    expect(inv.apiFiles).toBe(38);
    expect(inv.apiControllers).toBe(18);
    expect(inv.apiHintPaths).toBe(11);
    expect(inv.apiPackages).toBe(18);
    expect(inv.infraFiles).toBe(348);
    expect(inv.infraHintPaths).toBe(4);
    expect(inv.infraPackages).toBe(4);
    // 10 consumer = API + cay bi xoa + Base.Web + 7 API dang tat.
    expect(inv.infraConsumers).toBe(10);
    expect(inv.infraConsumersAfterDelete).toBe(9);
    expect(inv.infraConsumerList).toHaveLength(10);
    expect(inv.baseWebFiles).toBe(138);
    expect(inv.baseWebHintPaths).toBe(11);
    expect(inv.baseWebPackages).toBe(10);
    expect(inv.apiClosureProjects).toBe(2);
    expect(inv.apiClosureWebRefs).toBe(0);
  }, 120_000);

  it('DLL dung chung + freeze 153 entry ton tai that', () => {
    const inv = dryRun();
    expect(inv.dllCommonNet6Dlls).toBe(14);
    expect(inv.dllCommonHintRefs).toBe(257);
    expect(inv.apiClosureUniqueHintPaths).toBe(11);
    expect(inv.freezeParityRead).toBe(134);
    expect(inv.freezeCommentOnly).toBe(19);
    expect(inv.freezeManifestEntries).toBe(153);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(inv.freezeEntriesMissingFiles).toBe(0);
    expect(inv.freezeLiteralRefsMissing).toBe(0);
    expect(inv.liveUnclassifiedRefs).toBe(0);
    expect(inv.csprojLiveRefsToWeb).toBe(0);
  }, 120_000);

  it('API proof 6 buoc: flock/RAM gate, build Release, graph, probe hieu chuan', () => {
    const inv = dryRun();
    expect(inv.apiProofSteps).toBe(6);
    const plan = inv.apiProofPlan.map((p) => `${p.step} ${p.command} ${p.expect}`).join('\n');
    expect(plan).toContain('heavy-gate.lock');
    expect(plan).toContain('available >=1400MB');
    expect(plan).toContain('dotnet8/dotnet build');
    expect(plan).toContain('-c Release');
    expect(plan).toContain('bin/Release/net8.0');
    expect(plan).toContain('sln');
    expect(plan).toContain('15333');
    expect(plan).toContain('404 / 400 / 401 / 405');
    expect(plan).toContain('không restart 5333');
    expect(inv.slnProjects).toBe(4);
    expect(inv.slnTfmMismatchAfterDelete).toBe(1);
  }, 120_000);

  it('gate 460/461 da dat, blocker con lai ghi trung thuc, docs r167', () => {
    const inv = dryRun();
    expect(inv.blockers).toHaveLength(4);
    expect(inv.blockers[0]).toContain('460/461');
    expect(inv.blockers[0]).toContain('461/461');
    expect(doc).toContain('dot-2956');
    expect(doc).toContain('839c75502');
    expect(doc).toContain('460/461');
    expect(doc).toContain('KEEP/FREEZE từng entry');
    expect(doc).toContain('API build/run proof');
    expect(doc).toContain('KHÔNG xóa gì');
    expect(doc).toContain('không tự promote');
  }, 120_000);
});
