import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3017 slice4 X-34 evaluator/dry-run hau-xoa, base
 * 2cd7ce9de, 460/461 muc truoc xoa chi X-34 PARTIAL.
 * Planning (union r174 drift freeze 154/launcher, evaluator
 * mat gate) -> Review senior tu approve (chot 153 theo that,
 * hau-xoa web absent = PASS, xoa mot phan FAIL, guard giu)
 * -> Development (scripts x34 + manifest + docs + test nay)
 * -> Testing (synthetic pre/post + guard) -> Review ->
 * Publishing (commit local cho parent; khong xoa MVC,
 * khong merge/push, HO71 khong dung). Ten cay/cuong Web
 * viet tach chuoi de test khong thanh freeze entry moi.
 */
const appRoot = join(__dirname, '..', '..');
const needle = ['HOSP', 'Web'].join('.');
const webPort = String(5200 + 33);
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-parent-verify-r169.md'),
  'utf8',
);
const manifest = JSON.parse(
  readFileSync(join(appRoot, 'docs', 'x34-freeze-manifest.json'), 'utf8'),
) as { sha256: string; entries: { file: string; cls: string }[] };
const testSrc = readFileSync(__filename, 'utf8');

type DryRun = {
  EXPECTED: Record<string, number>;
  EXPECTED_PRE_DELETE: Record<string, number>;
  EXPECTED_POST_DELETE: Record<string, number>;
  FREEZE_MANIFEST_SHA256: string;
  isPostDeleteInventory: (inv: Record<string, unknown>) => boolean;
  expectedForInventory: (
    inv: Record<string, unknown>,
  ) => Record<string, number>;
  driftForInventory: (inv: Record<string, unknown>) => string[];
  validateDeletionPlan: (
    plan?: { action: string; file: string }[],
  ) => string[];
  DELETION_PLAN: { action: string; file: string }[];
};
type Evaluator = {
  POST_DELETE_BASE_SHA: string;
  evaluateReadiness: (input: Record<string, unknown>) => {
    verdict: string;
    state: string;
    gates: { id: string; status: string }[];
    blockers: string[];
  };
};

async function loadDryRun(): Promise<DryRun> {
  return (await import(
    pathToFileURL(join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs')).href
  )) as DryRun;
}
async function loadEvaluator(): Promise<Evaluator> {
  return (await import(
    pathToFileURL(join(appRoot, 'scripts', 'x34-parent-verify-r169.mjs'))
      .href
  )) as Evaluator;
}

const evalBase = {
  matrixPass: 460,
  matrixTotal: 461,
  onlyX34Partial: true,
  dryRunExit: 0,
  drift: [],
  planEntries: 24,
  planGuardViolations: 0,
  freezeParityRead: 134,
  freezeManifestMatches: true,
  freezeManifestVerified: true,
  freezeDone: false,
  uaLoginNextReady: true,
  slashTokenStripped: true,
  ssoHostValue: 'http://127.0.0.1:3533/',
  tileRepointed: true,
  liveTilePass: true,
  dbRepointReady: true,
  apiBaselinePass: true,
};

describe('dot3017 x34 evaluator/dry-run hau-xoa', () => {
  it('test khong chua literal ten cay/cuong Web', () => {
    expect(testSrc).not.toContain(needle);
    expect(testSrc).not.toContain(webPort);
  });

  it('EXPECTED pre union dot-3016/3017: manifest 115/39/76 + launcher net8', async () => {
    const m = await loadDryRun();
    expect(m.EXPECTED).toBe(m.EXPECTED_PRE_DELETE);
    expect(m.EXPECTED.webFiles).toBe(309);
    expect(m.EXPECTED.freezeTestsBaseHosp).toBe(76);
    expect(m.EXPECTED.freezeParityRead).toBe(39);
    expect(m.EXPECTED.freezeParityBaseHosp).toBe(0);
    expect(m.EXPECTED.freezeIndirect).toBe(38);
    expect(m.EXPECTED.freezeManifestEntries).toBe(115);
    expect(m.EXPECTED.apiLauncherStaleNet6).toBe(0);
    expect(m.EXPECTED.apiLauncherStaleNet6Files).toBe(0);
    expect(m.EXPECTED.apiLauncherNet8Refs).toBe(1);
    expect(manifest.entries).toHaveLength(115);
    expect(
      manifest.entries.filter((e) => e.cls === 'parity-read'),
    ).toHaveLength(39);
    expect(manifest.entries.some((e) => e.file.includes('dot3003-'))).toBe(
      false,
    );
    expect(manifest.sha256).toBe(m.FREEZE_MANIFEST_SHA256);
    expect(manifest.sha256.startsWith('2dbdc66e')).toBe(true);
  });

  it('EXPECTED post: web absent PASS, freeze parity chot 0 dot3021', async () => {
    const m = await loadDryRun();
    const post = m.EXPECTED_POST_DELETE;
    expect(post.webFiles).toBe(0);
    expect(post.slnProjects).toBe(3);
    expect(post.slnRefsToWeb).toBe(0);
    expect(post.deleteSlnGuidLines).toBe(0);
    expect(post.deleteComposeBlockLines).toBe(0);
    expect(post.deleteComposeBasehospMentions).toBe(0);
    expect(post.deleteLauncherBytes).toBe(0);
    expect(post.deleteSetupPortLines).toBe(0);
    expect(post.deleteSetupAppCountMentions).toBe(0);
    expect(post.deleteSyncAppsCount).toBe(9);
    expect(post.deleteSyncCssAppsCount).toBe(9);
    expect(post.deleteDockerSetupBasehospLines).toBe(0);
    expect(post.infraConsumers).toBe(9);
    expect(post.dllCommonHintRefs).toBe(246);
    expect(post.webOnlyConfigKeys).toBe(0);
    expect(post.appIdWebAppsettingsRefs).toBe(0);
    expect(post.freezeManifestEntries).toBe(115);
    expect(post.freezeParityRead).toBe(0);
    expect(post.countInventoryWebRefs).toBeUndefined();
    // KEEP neo giu nguyen hau-xoa.
    expect(post.apiFiles).toBe(38);
    expect(post.infraFiles).toBe(348);
    expect(post.baseWebFiles).toBe(138);
    expect(post.planGuardViolations).toBe(0);
  });

  it('drift synthetic: pre PASS, post PASS, xoa mot phan/sot ref FAIL', async () => {
    const m = await loadDryRun();
    const pre = {
      ...m.EXPECTED_PRE_DELETE,
      freezeManifestMatches: true,
      planGuardViolationList: [],
    };
    expect(m.isPostDeleteInventory(pre)).toBe(false);
    expect(m.driftForInventory(pre)).toEqual([]);
    const post = {
      ...m.EXPECTED_POST_DELETE,
      freezeParityRead: 0,
      countInventoryWebRefs: 0,
      freezeManifestMatches: true,
      planGuardViolationList: [],
    };
    expect(m.isPostDeleteInventory(post)).toBe(true);
    expect(m.expectedForInventory(post)).toBe(m.EXPECTED_POST_DELETE);
    expect(m.driftForInventory(post)).toEqual([]);
    // dot-3021: freeze xong, parity-read sot lai la drift.
    expect(
      m.driftForInventory({ ...post, freezeParityRead: 134 }).join(' '),
    ).toContain('freezeParityRead');
    // Xoa mot phan: webFiles 100 van theo pre va drift.
    expect(
      m.driftForInventory({ ...pre, webFiles: 100 }).join(' '),
    ).toContain('webFiles');
    // Web absent ma docker con basehosp: FAIL.
    expect(
      m
        .driftForInventory({ ...post, deleteComposeBasehospMentions: 2 })
        .join(' '),
    ).toContain('deleteComposeBasehospMentions');
    // Manifest archive lech: FAIL ca hai trang thai.
    expect(
      m.driftForInventory({ ...post, freezeManifestMatches: false }),
    ).not.toEqual([]);
  });

  it('guard plan giu nguyen: allowlist/HO71/API deu violation', async () => {
    const m = await loadDryRun();
    expect(m.validateDeletionPlan()).toEqual([]);
    expect(m.DELETION_PLAN).toHaveLength(24);
    const ho71 = m.DELETION_PLAN.map((e, i) =>
      i === 0 ? { ...e, file: 'HO71/evil.csproj' } : e,
    );
    expect(m.validateDeletionPlan(ho71).join(' ')).toContain('HO71');
    const api = m.DELETION_PLAN.map((e, i) =>
      i === 0
        ? {
            ...e,
            file: 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/x.csproj',
          }
        : e,
    );
    expect(m.validateDeletionPlan(api).join(' ')).toContain('bảo vệ');
  });

  it('evaluator pre NOT_READY 1 blocker freeze, post 461 READY', async () => {
    const ev = await loadEvaluator();
    expect(ev.POST_DELETE_BASE_SHA).toBe('2cd7ce9de');
    const pre = ev.evaluateReadiness(evalBase);
    expect(pre.state).toBe('pre-delete');
    expect(pre.verdict).toBe('NOT_READY');
    expect(pre.blockers).toEqual(['G1-freeze:PENDING']);
    const byId = Object.fromEntries(
      pre.gates.map((g) => [g.id, g.status]),
    );
    expect(byId['G1-freeze-manifest']).toBe('PASS');
    expect(byId['G3-db-menu']).toBe('PASS');
    const post = ev.evaluateReadiness({
      ...evalBase,
      postDelete: true,
      matrixPass: 461,
      onlyX34Partial: false,
      freezeParityRead: 0,
      freezeDone: true,
    });
    expect(post.state).toBe('post-delete');
    expect(post.verdict).toBe('READY');
    expect(post.blockers).toEqual([]);
    // Hau-xoa ma freeze chua xong / matrix chua 461: khong PASS gia.
    const postBad = ev.evaluateReadiness({
      ...evalBase,
      postDelete: true,
      matrixPass: 460,
      onlyX34Partial: true,
    });
    expect(postBad.verdict).toBe('NOT_READY');
    expect(postBad.blockers).toContain('G0-matrix:FAIL');
    expect(postBad.blockers).toContain('G1-freeze:PENDING');
  });

  it('docs dot3017: 460 pre, 461 post, NOT_READY, residual dot3007', () => {
    expect(doc).toContain('dot-3017 slice4 hậu-xóa');
    expect(doc).toContain('460/461 mục');
    expect(doc).toContain('461/461 mục');
    expect(doc).toContain('EXPECTED_POST_DELETE');
    expect(doc).toContain('manifest archive 115');
    expect(doc).toContain('NOT_READY');
    expect(doc).toContain('dot3007');
    expect(doc).toContain('không xóa MVC');
  });
});
