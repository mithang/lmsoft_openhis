import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2947 review166 slice5 X-34: re-verify deletion inventory
 * tai cb6fb5c79, drift 0 so r165 (freeze manifest, parity test
 * freeze, AppId, launcher API net6.0 warning). Quy trinh 6
 * buoc: Planning (diff r165..base chi file Next, 0 file cay
 * .NET/docker/SSO/launcher) -> Review (senior tu approve:
 * khong drift thi khong sua EXPECTED/manifest; bo sung chot
 * AppId/launcher/manifest entry + checklist kich hoat khi
 * 460/461) -> Development (dry-run + docs inventory) ->
 * Testing (test nay + dot2936/dot2929/dot2918/dot2910) ->
 * Review -> Publishing (commit local cho parent; TUYET DOI
 * khong xoa Web MVC/file nao, khong sua launcher runtime,
 * khong merge/push/deploy/login). X-34 giu PARTIAL, khong tu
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
  freezeManifestEntries: number;
  freezeManifestBase: string;
  appIdNextCodeRefs: number;
  appIdNextCodeFileList: string[];
  appIdEnvExampleRefs: number;
  appIdWebAppsettingsRefs: number;
  appIdInApiAppsettings: number;
  apiLauncherStaleNet6: number;
  apiLauncherStaleNet6Files: number;
  apiLauncherStaleNet6FileList: string[];
  apiLauncherNet8Refs: number;
  countInventoryWebRefs: number;
  liveUnclassifiedRefs: number;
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

describe('dot2947 X-34 deletion inventory re-verify r166', () => {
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
    expect(script).toContain('dot-2947 r166');
  });

  it('drift 0 so r165 tai cb6fb5c79: cay/freeze/manifest khop', () => {
    const inv = dryRun();
    expect(inv.webFiles).toBe(309);
    expect(inv.apiFiles).toBe(38);
    expect(inv.freezeParityRead).toBe(134);
    expect(inv.freezeCommentOnly).toBe(19);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(inv.freezeManifestEntries).toBe(153);
    expect(inv.freezeManifestBase).toBe('986cb168e');
    expect(inv.countInventoryWebRefs).toBe(1);
    expect(inv.liveUnclassifiedRefs).toBe(0);
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
  }, 120_000);

  it('AppId song phia Next, khong phu thuoc appsettings Web bi xoa', () => {
    const inv = dryRun();
    expect(inv.appIdNextCodeRefs).toBe(2);
    expect(inv.appIdNextCodeFileList).toEqual([
      'nextjs/apps/web-base-hosp/src/app/api/thong-bao/route.ts',
      'nextjs/apps/web-base-hosp/src/lib/env.ts',
    ]);
    expect(inv.appIdEnvExampleRefs).toBe(1);
    expect(inv.appIdWebAppsettingsRefs).toBe(1);
    expect(inv.appIdInApiAppsettings).toBe(0);
  }, 120_000);

  it('launcher API stale net6.0 con dung 1 file, chua sua runtime', () => {
    const inv = dryRun();
    expect(inv.apiLauncherStaleNet6).toBe(1);
    expect(inv.apiLauncherStaleNet6Files).toBe(1);
    expect(inv.apiLauncherStaleNet6FileList).toEqual(['run-base-api.sh']);
    expect(inv.apiLauncherNet8Refs).toBe(0);
  }, 120_000);

  it('checklist kich hoat khi 460/461, plan/blocker giu nguyen', () => {
    const inv = dryRun();
    expect(inv.deletionPlan).toHaveLength(24);
    expect(inv.deletionPlanMissing).toBe(0);
    expect(inv.parentChecklist).toHaveLength(8);
    expect(inv.parentChecklist[0]).toContain('460/461');
    expect(inv.parentChecklist.join('\n')).toContain('461/461');
    expect(inv.blockers).toHaveLength(4);
    expect(inv.blockers.join('\n')).toContain('460/461');
    expect(inv.blockers.join('\n')).toContain('461/461');
  }, 120_000);

  it('docs ghi r166/dot-2947, khong tu promote X-34', () => {
    expect(doc).toContain('dot-2947');
    expect(doc).toContain('cb6fb5c79');
    expect(doc).toContain('drift 0 so r165');
    expect(doc).toContain('Checklist parent verify khi 460/461');
    expect(doc).toContain('apiLauncherStaleNet6Files=1');
    expect(doc).toContain('KHÔNG xóa gì');
    expect(doc).toContain('không tự promote');
  });
});
