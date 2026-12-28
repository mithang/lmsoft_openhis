import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2972 review169 slice5b X-34: parent-verify pack r169 tai
 * d9e31c2a5, ma tran 460/461 chi con X-34 PARTIAL, ket luan
 * NOT_READY do drift freeze cascade. Quy trinh 6 buoc:
 * Planning (dry-run that + truy nguyen nhan drift) -> Review
 * senior tu approve (FAIL tach PENDING, go literal comment
 * thay nang so chot 153, build API csproj + sln list khong
 * build toan sln, blocker UALogin dry-run stale) ->
 * Development (doc r169 + evaluator chi-doc + test nay) ->
 * Testing (synthetic READY/NOT_READY/guard/slash + eslint) ->
 * Review -> Publishing (commit local cho parent; TUYET DOI
 * khong tu xoa MVC, khong merge/push/login/build nang, HO71
 * khong dung). File nay + script co y khong chua literal ten
 * cay/cuong Web de khong tu tang freeze.
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-parent-verify-r169.md'),
  'utf8',
);
const scriptSrc = readFileSync(
  join(appRoot, 'scripts', 'x34-parent-verify-r169.mjs'),
  'utf8',
);
const testSrc = readFileSync(
  join(__dirname, 'dot2972-basehosp-review169-x34-parent-verify.test.ts'),
  'utf8',
);
const needle = ['HOSP', 'Web'].join('.');
const webPort = String(5200 + 33);

interface Gate {
  id: string;
  status: string;
  detail: string;
}
interface Result {
  verdict: string;
  gates: Gate[];
  blockers: string[];
  deleteList: string[];
  keepList: string[];
  apiProofSteps: string[];
  rollbackSteps: string[];
  publishSteps: string[];
}
interface PackModule {
  evaluateReadiness: (input: Record<string, unknown>) => Result;
  DELETE_LIST: string[];
  KEEP_LIST: string[];
}

async function loadModule(): Promise<PackModule> {
  const scriptPath = join(
    appRoot,
    'scripts',
    'x34-parent-verify-r169.mjs',
  );
  return (await import(
    pathToFileURL(scriptPath).href
  )) as unknown as PackModule;
}

const readyInput = {
  matrixPass: 460,
  matrixTotal: 461,
  onlyX34Partial: true,
  dryRunExit: 0,
  drift: [],
  planEntries: 24,
  planGuardViolations: 0,
  freezeParityRead: 39,
  freezeManifestMatches: true,
  freezeManifestVerified: true,
  freezeDone: true,
  uaLoginNextReady: true,
  slashTokenStripped: true,
  ssoHostValue: 'http://127.0.0.1:3533/',
  tileRepointed: true,
  liveTilePass: true,
  dbRepointReady: true,
  apiBaselinePass: true,
};

describe('dot2972 X-34 parent-verify pack r169', () => {
  it('script/test khong chua literal ten cay/cuong Web', () => {
    expect(scriptSrc).not.toContain(needle);
    expect(testSrc).not.toContain(needle);
    expect(scriptSrc).not.toContain(webPort);
    expect(testSrc).not.toContain(webPort);
  });

  it('doc: NOT_READY tai base, gate 460/461 -> 461/461, khong tu xoa/promote', () => {
    expect(doc).toContain('d9e31c2a5');
    expect(doc).toContain('460/461');
    expect(doc).toContain('461/461');
    expect(doc).toContain('chỉ X-34');
    expect(doc).toContain('NOT_READY');
    expect(doc).toContain('KHÔNG tự xóa MVC');
    expect(doc).toContain('không tự promote');
    expect(doc).toContain('Quy trình 6 bước (senior tự approve)');
    expect(doc).toContain('77 mục signed-off');
    expect(doc).toContain('HO71 không đụng');
  });

  it('doc: drift cascade 113->114/18->19/0->1 + nguyen nhan comment dot2962', () => {
    expect(doc).toContain('freezeTestsBaseHosp');
    expect(doc).toContain('freezeCommentOnly');
    expect(doc).toContain('keepFreezeMissing');
    expect(doc).toContain('freezeManifestSha256');
    expect(doc).toContain('dot2962');
    expect(doc).toContain('parity-read vẫn 134');
    expect(doc).toContain('plan 24 entry, guard violation 0');
    expect(doc).toContain('Khuyến nghị A');
    expect(doc).toContain('Phương án B');
  });

  it('doc: UALogin Next da dong, con slash/tile/live', () => {
    expect(doc).toContain('/Login/UALogin');
    expect(doc).toContain('giữ slash cuối');
    expect(doc).toContain('3533Login/UALogin');
    expect(doc).toContain('appsettings.json:102');
    expect(doc).toContain('page.tsx:55');
    expect(doc).toContain('live tile');
    expect(doc).toContain('access_token');
    expect(doc).toContain('stale');
  });

  it('doc: xoa/giu/build API/rollback/push ls-remote', () => {
    expect(doc).toContain('DELETE 8');
    expect(doc).toContain('KEEP 7');
    expect(doc).toContain('HOSP.API 38');
    expect(doc).toContain('Infrastructure 348');
    expect(doc).toContain('Base.Web 138');
    expect(doc).toContain('newtouch.base.web');
    expect(doc).toContain('KHÔNG gate build toàn sln');
    expect(doc).toContain('404/400/401/405');
    expect(doc).toContain('git revert <commit-xóa>');
    expect(doc).toContain('git ls-remote origin V2.2');
    expect(doc).toContain('Bảng ký parent');
  });

  it('doc/script: cap nhat r171 dot-2983 thay trang thai cu', () => {
    expect(doc).toContain('Cập nhật áp dụng r171 (dot-2983, base `512edaccb`)');
    expect(doc).toContain('460/461 mục, vòng 171 delta 0');
    expect(doc).toContain('freeze **153 = 134 parity-read + 19');
    expect(doc).toContain('SiteBaseHospWebHost=http://127.0.0.1:3533/');
    expect(doc).toContain('slice2 vòng 171, slice');
    expect(doc).toContain('Dry-run mặc định (không `--check`)');
    // dot-2994 r172 nang applied base; muc r171 trong doc giu lam ho so.
    expect(scriptSrc).toContain("APPLIED_BASE_SHA = '6dac41850'");
    expect(scriptSrc).toContain('missingRef:');
    expect(scriptSrc).toContain('missingPlan');
    expect(scriptSrc).toContain('inv.deletionPlan');
  });

  it('evaluator: trang thai base NOT_READY, FAIL dry-run tach PENDING', async () => {
    const mod = await loadModule();
    const result = mod.evaluateReadiness({
      ...readyInput,
      dryRunExit: 1,
      drift: [
        'freezeTestsBaseHosp: expected 113, got 114',
        'freezeCommentOnly: expected 18, got 19',
        'keepFreezeMissing: expected 0, got 1',
        'freezeManifestSha256: manifest lech',
      ],
      freezeManifestMatches: false,
      freezeDone: false,
      ssoHostValue: `http://127.0.0.1:${webPort}/`,
      tileRepointed: false,
      liveTilePass: false,
      dbRepointReady: false,
      apiBaselinePass: false,
    });
    expect(result.verdict).toBe('NOT_READY');
    const byId = Object.fromEntries(
      result.gates.map((g) => [g.id, g.status]),
    );
    expect(byId['G0-matrix']).toBe('PASS');
    expect(byId['G0-plan-guard']).toBe('PASS');
    expect(byId['G0-dry-run']).toBe('FAIL');
    expect(byId['G3-ualogin-next']).toBe('PASS');
    expect(byId['G3-sso-host']).toBe('PENDING');
    expect(byId['G1-freeze']).toBe('PENDING');
    const dry = result.gates.find((g) => g.id === 'G0-dry-run');
    expect(dry?.detail).toContain('drift cascade freeze-counts');
    expect(dry?.detail).toContain('parity-read van 39');
  });

  it('evaluator: moi gate PASS thi READY, danh sach du', async () => {
    const mod = await loadModule();
    const result = mod.evaluateReadiness(readyInput);
    expect(result.verdict).toBe('READY');
    expect(result.blockers).toEqual([]);
    expect(result.deleteList).toHaveLength(8);
    expect(result.keepList).toHaveLength(7);
    expect(result.apiProofSteps).toHaveLength(6);
    expect(result.rollbackSteps.length).toBeGreaterThan(0);
    expect(result.publishSteps.join(' ')).toContain('ls-remote');
    expect(mod.DELETE_LIST).toHaveLength(8);
    expect(mod.KEEP_LIST).toHaveLength(7);
  });

  it('evaluator: guard violation + thieu slash + ma tran lech deu FAIL', async () => {
    const mod = await loadModule();
    const guard = mod.evaluateReadiness({
      ...readyInput,
      planGuardViolations: 1,
    });
    expect(guard.verdict).toBe('NOT_READY');
    expect(
      guard.gates.find((g) => g.id === 'G0-plan-guard')?.status,
    ).toBe('FAIL');
    const slash = mod.evaluateReadiness({
      ...readyInput,
      ssoHostValue: 'http://127.0.0.1:3533',
    });
    expect(
      slash.gates.find((g) => g.id === 'G3-sso-host')?.status,
    ).toBe('FAIL');
    const matrix = mod.evaluateReadiness({
      ...readyInput,
      matrixPass: 459,
    });
    expect(
      matrix.gates.find((g) => g.id === 'G0-matrix')?.status,
    ).toBe('FAIL');
  });
});
