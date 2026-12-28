import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3009 review174 slice4 X-34 G2-api-baseline: base
 * 6dac41850, 460/461 muc vong 174, chi X-34 PARTIAL. Quy
 * trinh 6 buoc: Planning (Pha 2: build/graph/probe) ->
 * Review senior tu approve (PASS chi khi build that 0 Error
 * + graph API khong cham cay Web + probe cong tam khop hieu
 * chuan 5333) -> Development (evaluator apiBaselinePass +
 * docs parent-verify + test nay) -> Testing (build Release
 * flock/RAM + probe 15333 that + targeted/eslint) -> Review
 * (gate khac giu nguyen, NOT_READY) -> Publishing (commit
 * local cho parent; khong merge/push/xoa MVC/deploy, 7 API
 * khac giu tat, HO71 khong dung, khong tu promote).
 * File nay + script khong chua literal ten cay/cuong Web.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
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
    'dot3009-basehosp-review174-api-baseline.test.ts',
  ),
  'utf8',
);
const apiCsproj = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.Base',
    'Newtouch.HIS.Base.HOSP.API',
    'Newtouch.HIS.Base.HOSP.API.csproj',
  ),
  'utf8',
);
const infraCsproj = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.Base',
    'Newtouch.HIS.Base.Infrastructure',
    'Newtouch.HIS.Base.Infrastructure.csproj',
  ),
  'utf8',
);
const launcher = readFileSync(
  join(repoRoot, 'run-base-api.sh'),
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

describe('dot3009 X-34 api-baseline r174', () => {
  it('script/test khong chua literal ten cay/cuong Web', () => {
    expect(scriptSrc).not.toContain(needle);
    expect(testSrc).not.toContain(needle);
    expect(scriptSrc).not.toContain(webPort);
    expect(testSrc).not.toContain(webPort);
  });

  it('docs r174: G2 PASS bang chung build/graph/probe that', () => {
    expect(doc).toContain(
      'Cập nhật r174 slice4 (dot-3009, base `6dac41850`)',
    );
    expect(doc).toContain('460/461 mục, vòng 174');
    expect(doc).toContain('G2-api-baseline: PASS');
    expect(doc).toContain('0 Error / 36 Warning');
    expect(doc).toContain('2421MB');
    expect(doc).toContain('d69522c649f407af');
    expect(doc).toContain('chạm cây Web 0');
    expect(doc).toContain('15333');
    expect(doc).toContain('404');
    expect(doc).toContain('401');
    expect(doc).toContain('405');
    expect(doc).toContain('NOT_READY');
    expect(pack).toContain(
      'Đính chính r174 slice4 (dot-3009, base `6dac41850`',
    );
    expect(pack).toContain('G2-api-baseline');
  });

  it('CLI r174: apiBaselinePass true, base moi', () => {
    expect(scriptSrc).toContain("APPLIED_BASE_SHA = '6dac41850'");
    expect(scriptSrc).toContain('apiBaselinePass: true');
    expect(scriptSrc).toContain('ap r174 base');
  });

  it('graph API: 1 ProjectReference Infrastructure, khong cham Web', () => {
    const refs = [
      ...apiCsproj.matchAll(/<ProjectReference Include="([^"]+)"/g),
    ].map((m) => m[1]);
    expect(refs).toHaveLength(1);
    expect(refs[0]).toContain('Newtouch.HIS.Base.Infrastructure');
    expect(apiCsproj).not.toContain(needle);
    expect(apiCsproj).toContain('<TargetFramework>net8.0</TargetFramework>');
    const infraRefs = [
      ...infraCsproj.matchAll(/<ProjectReference Include="([^"]+)"/g),
    ];
    expect(infraRefs).toHaveLength(0);
    const hintPaths = [
      ...(apiCsproj + infraCsproj).matchAll(/<HintPath>([^<]+)<\/HintPath>/g),
    ].map((m) => m[1]);
    expect(hintPaths).toHaveLength(15);
    for (const h of hintPaths) {
      expect(h).toContain('his-dll-common');
      expect(h).not.toContain(needle);
    }
    const packages = [
      ...(apiCsproj + infraCsproj).matchAll(
        /<PackageReference Include="([^"]+)"/g,
      ),
    ];
    expect(packages).toHaveLength(22);
  });

  it('launcher API net8.0 cong 5333, khong stale net6.0', () => {
    expect(launcher).toContain('bin/Release/net8.0/');
    expect(launcher).toContain('127.0.0.1:5333');
    expect(launcher).not.toContain('bin/Release/net6.0/');
  });

  it('api PASS + moi gate PASS thi READY, detail co bang chung', async () => {
    const mod = await loadModule();
    expect(mod.APPLIED_BASE_SHA).toBe('6dac41850');
    const result = mod.evaluateReadiness(readyInput);
    expect(result.verdict).toBe('READY');
    expect(result.blockers).toEqual([]);
    const api = result.gates.find(
      (g) => g.id === 'G2-api-baseline',
    );
    expect(api?.status).toBe('PASS');
    expect(api?.detail).toContain('0 Error/36 Warning');
    expect(api?.detail).toContain('d69522c6');
    expect(api?.detail).toContain('404/400/401/405');
  });

  it('api chua baseline thi PENDING blocker, NOT_READY', async () => {
    const mod = await loadModule();
    const result = mod.evaluateReadiness({
      ...readyInput,
      apiBaselinePass: false,
    });
    expect(result.verdict).toBe('NOT_READY');
    expect(result.blockers).toEqual(['G2-api-baseline:PENDING']);
    const api = result.gates.find(
      (g) => g.id === 'G2-api-baseline',
    );
    expect(api?.detail).toContain('launcher da net8.0');
    expect(api?.detail).not.toContain('net6.0 stale');
  });
});
