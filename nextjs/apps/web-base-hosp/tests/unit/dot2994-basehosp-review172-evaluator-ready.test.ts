import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2994 review172 slice4 X-34 evaluator ready-state: base
 * 3211aeb54, 460/461 muc vong 172, chi X-34 PARTIAL. Quy trinh
 * 6 buoc: Planning (bang chung live r171 + dry-run xanh tai
 * base + residual slash-cuoi) -> Review senior tu approve
 * (live PASS chi dong gate co bang chung; slash token tach
 * gate fail-closed, slice1 chua merge van blocker) ->
 * Development (evaluator/docs/test nay; khong dung dry-run/
 * freeze/middleware/inventory) -> Testing (synthetic READY/
 * NOT_READY + evaluator/dry-run read-only + eslint) -> Review
 * -> Publishing (commit local cho parent; khong merge/push/
 * xoa MVC/deploy, HO71 khong dung, khong tu promote). File
 * nay + script khong chua literal ten cay/cuong Web.
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-parent-verify-r169.md'),
  'utf8',
);
const pack = readFileSync(
  join(appRoot, 'docs', 'x34-parent-verify-pack.md'),
  'utf8',
);
const scriptSrc = readFileSync(
  join(appRoot, 'scripts', 'x34-parent-verify-r169.mjs'),
  'utf8',
);
const testSrc = readFileSync(
  join(
    __dirname,
    'dot2994-basehosp-review172-evaluator-ready.test.ts',
  ),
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
}

async function loadModule(): Promise<{
  evaluateReadiness: (input: Record<string, unknown>) => Result;
  APPLIED_BASE_SHA: string;
}> {
  const scriptPath = join(
    appRoot,
    'scripts',
    'x34-parent-verify-r169.mjs',
  );
  return (await import(pathToFileURL(scriptPath).href)) as never;
}

const readyInput = {
  matrixPass: 460,
  matrixTotal: 461,
  onlyX34Partial: true,
  dryRunExit: 0,
  drift: [],
  planEntries: 24,
  planGuardViolations: 0,
  freezeParityRead: 134,
  freezeManifestMatches: true,
  freezeDone: true,
  uaLoginNextReady: true,
  slashTokenStripped: true,
  ssoHostValue: 'http://127.0.0.1:3533/',
  tileRepointed: true,
  liveTilePass: true,
  dbRepointReady: true,
  apiBaselinePass: true,
};

describe('dot2994 X-34 evaluator r172', () => {
  it('script/test khong chua literal ten cay/cuong Web', () => {
    expect(scriptSrc).not.toContain(needle);
    expect(testSrc).not.toContain(needle);
    expect(scriptSrc).not.toContain(webPort);
    expect(testSrc).not.toContain(webPort);
  });

  it('docs r172: base moi, live PASS, blocker con lai du', () => {
    expect(doc).toContain('Cập nhật r172 (dot-2994, base `3211aeb54`)');
    expect(doc).toContain('460/461 mục, vòng 172');
    expect(doc).toContain('G3-live-tile PASS');
    expect(doc).toContain('idle 11,9 phút');
    expect(doc).toContain('G3-ualogin-slash-token');
    expect(doc).toContain('chưa merge');
    expect(doc).toContain('G1-freeze');
    expect(doc).toContain('G3-tile');
    expect(doc).toContain('G3-db-menu');
    expect(doc).toContain('G2-api-baseline');
    expect(doc).toContain('NOT_READY');
    expect(doc).toContain('không tự');
    expect(pack).toContain('Đính chính r172 (dot-2994, base `3211aeb54`');
    expect(pack).toContain('G3-ualogin-slash-token');
  });

  it('CLI fail-closed: live tile true, slash token false tai base', () => {
    expect(scriptSrc).toContain("APPLIED_BASE_SHA = '3211aeb54'");
    expect(scriptSrc).toContain('liveTilePass: true');
    expect(scriptSrc).toContain('slashTokenStripped: false');
    expect(scriptSrc).toContain('ap r172 base');
  });

  it('moi gate PASS (gom slash token) thi READY', async () => {
    const mod = await loadModule();
    expect(mod.APPLIED_BASE_SHA).toBe('3211aeb54');
    const result = mod.evaluateReadiness(readyInput);
    expect(result.verdict).toBe('READY');
    expect(result.blockers).toEqual([]);
    expect(
      result.gates.find((g) => g.id === 'G3-ualogin-slash-token')
        ?.status,
    ).toBe('PASS');
    expect(
      result.gates.find((g) => g.id === 'G3-live-tile')?.detail,
    ).toContain('live r171 PASS');
  });

  it('trang thai base r172: NOT_READY, dung 5 blocker PENDING', async () => {
    const mod = await loadModule();
    const result = mod.evaluateReadiness({
      ...readyInput,
      freezeDone: false,
      slashTokenStripped: false,
      tileRepointed: false,
      dbRepointReady: false,
      apiBaselinePass: false,
    });
    expect(result.verdict).toBe('NOT_READY');
    expect(result.blockers).toEqual([
      'G1-freeze:PENDING',
      'G3-ualogin-slash-token:PENDING',
      'G3-tile:PENDING',
      'G3-db-menu:PENDING',
      'G2-api-baseline:PENDING',
    ]);
    const byId = Object.fromEntries(
      result.gates.map((g) => [g.id, g.status]),
    );
    expect(byId['G0-dry-run']).toBe('PASS');
    expect(byId['G3-live-tile']).toBe('PASS');
    expect(byId['G3-sso-host']).toBe('PASS');
    const slash = result.gates.find(
      (g) => g.id === 'G3-ualogin-slash-token',
    );
    expect(slash?.detail).toContain('308');
    expect(slash?.detail).toContain('chua merge');
  });

  it('thieu slash-token du moi gate khac PASS van NOT_READY', async () => {
    const mod = await loadModule();
    const result = mod.evaluateReadiness({
      ...readyInput,
      slashTokenStripped: false,
    });
    expect(result.verdict).toBe('NOT_READY');
    expect(result.blockers).toEqual([
      'G3-ualogin-slash-token:PENDING',
    ]);
  });
});
