import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3004 review173 slice5 X-34 evaluator READY-state: base
 * 56b6f4ed8, 460/461 muc vong 173, chi X-34 PARTIAL. Quy trinh
 * 6 buoc: Planning (bang chung r172 da merge: slash-token
 * dot-2997 + live, freeze/menu dot-2992, mobile/nginx/
 * launcher dot-2993) -> Review senior tu approve (gate PASS
 * chi khi merge + live/verify that; manifest/menu demo khong
 * thay freeze that/DB dich; comment launcher khong thay DLL
 * stale) -> Development (evaluator + docs parent-verify +
 * test nay; khong dung mobile/nginx/dry-run/freeze manifest/
 * launcher/Shell/HO71) -> Testing (synthetic READY/NOT_READY
 * + evaluator/dry-run read-only + eslint) -> Review (4
 * blocker PENDING) -> Publishing (commit local cho parent;
 * khong merge/push/xoa MVC/login/build, khong tu promote).
 * File nay + script khong chua literal ten cay/cuong Web.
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
    'dot3004-basehosp-review173-evaluator-ready.test.ts',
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

describe('dot3004 X-34 evaluator r173', () => {
  it('script/test khong chua literal ten cay/cuong Web', () => {
    expect(scriptSrc).not.toContain(needle);
    expect(testSrc).not.toContain(needle);
    expect(scriptSrc).not.toContain(webPort);
    expect(testSrc).not.toContain(webPort);
  });

  it('docs r173: base moi, 7 PASS/4 PENDING, lenh pha + rollback', () => {
    expect(doc).toContain('Cập nhật r173 (dot-3004, base `56b6f4ed8`)');
    expect(doc).toContain('460/461 mục, vòng 173');
    expect(doc).toContain('7 PASS');
    expect(doc).toContain('4 PENDING');
    expect(doc).toContain('G3-ualogin-slash-token | PASS');
    expect(doc).toContain('dot-2997');
    expect(doc).toContain('G1-freeze');
    expect(doc).toContain('G3-tile');
    expect(doc).toContain('G3-db-menu');
    expect(doc).toContain('G2-api-baseline');
    expect(doc).toContain('NOT_READY');
    expect(doc).toContain('Pha 4 xóa');
    expect(doc).toContain('Pha 6 rollback');
    expect(doc).toContain('git revert');
    expect(pack).toContain('Đính chính r173 (dot-3004, base `56b6f4ed8`');
    expect(pack).toContain('7 PASS / 4 PENDING / 0 FAIL');
  });

  it('CLI r173: slash token true theo live r172, base moi', () => {
    expect(scriptSrc).toContain("APPLIED_BASE_SHA = '56b6f4ed8'");
    expect(scriptSrc).toContain('slashTokenStripped: true');
    expect(scriptSrc).toContain('liveTilePass: true');
    expect(scriptSrc).toContain('ap r173 base');
  });

  it('moi gate PASS thi READY', async () => {
    const mod = await loadModule();
    expect(mod.APPLIED_BASE_SHA).toBe('56b6f4ed8');
    const result = mod.evaluateReadiness(readyInput);
    expect(result.verdict).toBe('READY');
    expect(result.blockers).toEqual([]);
    expect(result.gates).toHaveLength(11);
    expect(
      result.gates.find((g) => g.id === 'G3-ualogin-slash-token')
        ?.detail,
    ).toContain('live r172 PASS');
  });

  it('trang thai base r173: NOT_READY, dung 4 blocker PENDING', async () => {
    const mod = await loadModule();
    const result = mod.evaluateReadiness({
      ...readyInput,
      freezeDone: false,
      tileRepointed: false,
      dbRepointReady: false,
      apiBaselinePass: false,
    });
    expect(result.verdict).toBe('NOT_READY');
    expect(result.blockers).toEqual([
      'G1-freeze:PENDING',
      'G3-tile:PENDING',
      'G3-db-menu:PENDING',
      'G2-api-baseline:PENDING',
    ]);
    const byId = Object.fromEntries(
      result.gates.map((g) => [g.id, g.status]),
    );
    expect(byId['G0-dry-run']).toBe('PASS');
    expect(byId['G3-ualogin-slash-token']).toBe('PASS');
    expect(byId['G3-live-tile']).toBe('PASS');
    expect(byId['G3-sso-host']).toBe('PASS');
    expect(
      result.gates.filter((g) => g.status === 'PASS'),
    ).toHaveLength(7);
    const freeze = result.gates.find((g) => g.id === 'G1-freeze');
    expect(freeze?.detail).toContain('dot-2992');
    const tile = result.gates.find((g) => g.id === 'G3-tile');
    expect(tile?.detail).toContain('dot-2993');
    const api = result.gates.find(
      (g) => g.id === 'G2-api-baseline',
    );
    expect(api?.detail).toContain('net6.0 stale');
  });

  it('mot gate PENDING du moi gate khac PASS van NOT_READY', async () => {
    const mod = await loadModule();
    const result = mod.evaluateReadiness({
      ...readyInput,
      freezeDone: false,
    });
    expect(result.verdict).toBe('NOT_READY');
    expect(result.blockers).toEqual(['G1-freeze:PENDING']);
  });
});
