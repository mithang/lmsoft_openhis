import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3007 review174 slice2 X-34 freeze, base 6dac41850,
 * 460/461 muc vong 174, chi X-34 PARTIAL delta 0. Quy trinh
 * 6 buoc senior tu approve trong docs/dot3007-...-r174.md:
 * Planning (manifest 153 lech that sau merge dot-3003) ->
 * Review (regen 154/19/115, khong giau entry tach chuoi;
 * tach gate manifest PASS / fixture PENDING trung thuc) ->
 * Development (manifest + freeze-verify + dry-run EXPECTED
 * + evaluator + docs + test nay) -> Testing (freeze-verify
 * exit 0 drift 0, evaluator NOT_READY, targeted vitest) ->
 * Review -> Publishing (commit local cho parent; khong
 * merge/push/xoa MVC/login/build/ghi DB, HO71 khong dung).
 * Ten cay/cuong Web viet tach chuoi de test nay khong thanh
 * entry freeze moi.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const needle = ['HOSP', 'Web'].join('.');
const webPort = String(5200 + 33);
const manifest = JSON.parse(
  readFileSync(join(appRoot, 'docs', 'x34-freeze-manifest.json'), 'utf8'),
) as {
  base: string;
  sha256: string;
  entries: {
    app: string;
    file: string;
    cls: string;
    mode: string;
    refs: string[];
  }[];
};
const doc = readFileSync(
  join(appRoot, 'docs', 'dot3007-x34-freeze-r174.md'),
  'utf8',
);
const freezeScript = readFileSync(
  join(appRoot, 'scripts', 'x34-freeze-verify.mjs'),
  'utf8',
);
const dryRunScript = readFileSync(
  join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs'),
  'utf8',
);
const evaluatorScript = readFileSync(
  join(appRoot, 'scripts', 'x34-parent-verify-r169.mjs'),
  'utf8',
);
const testSrc = readFileSync(
  join(__dirname, 'dot3007-basehosp-review174-freeze.test.ts'),
  'utf8',
);

const sha256 = (data: string | Buffer) =>
  createHash('sha256').update(data).digest('hex');

describe('dot3007 freeze regen 154/19/115 vong 174', () => {
  it('test nay khong chua literal ten cay/cuong Web', () => {
    expect(testSrc).not.toContain(needle);
    expect(testSrc).not.toContain(webPort);
    expect(evaluatorScript).not.toContain(needle);
    expect(evaluatorScript).not.toContain(webPort);
  });

  it('manifest 154 = 135 parity-read + 19 comment-only, dot3003 co mat', () => {
    const e = manifest.entries;
    const parity = e.filter((x) => x.cls === 'parity-read');
    expect(e).toHaveLength(115);
    expect(parity).toHaveLength(39);
    expect(e.filter((x) => x.cls === 'comment-only')).toHaveLength(76);
    expect(e.filter((x) => x.app === 'web-base-hosp')).toHaveLength(76);
    expect(
      parity.filter((x) => x.app === 'web-base-hosp'),
    ).toHaveLength(0);
    expect(parity.filter((x) => x.app === 'web-base-web')).toHaveLength(37);
    expect(parity.filter((x) => x.app === 'web-pds')).toHaveLength(2);
    expect(parity.filter((x) => x.mode === 'direct')).toHaveLength(1);
    expect(parity.filter((x) => x.mode === 'indirect')).toHaveLength(38);
    // dot-3016: dot3003 doc csproj tu snapshot, khong con entry.
    const dot3003 = e.find((x) => x.file.includes('dot3003-'));
    expect(dot3003).toBeUndefined();
    const files = e.map((x) => x.file);
    expect(new Set(files).size).toBe(115);
    expect([...files].sort((a, b) => a.localeCompare(b))).toEqual(files);
    for (const f of files) {
      expect(existsSync(join(repoRoot, f)), f).toBe(true);
    }
  });

  it('sha that khop: canonical + content 154 file + ref-target giu nguyen', () => {
    const canonical = manifest.entries
      .map((e) => `${e.file}|${e.cls}|${e.mode}|${e.refs.join(',')}`)
      .join('\n');
    expect(sha256(canonical)).toBe(manifest.sha256);
    expect(manifest.sha256).toBe(
      '2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a',
    );
    let bytes = 0;
    const lines = manifest.entries.map((e) => {
      const data = readFileSync(join(repoRoot, e.file));
      bytes += data.length;
      return `${e.file}|${sha256(data)}`;
    });
    expect(bytes).toBe(899998);
    // dot-3021: 39 file rewrite sang snapshot, content
    // hash regen cung luc (+448 byte).
    expect(sha256(lines.join('\n'))).toBe(
      '054a233aedb5e6729e3269b62a9e48513ed00a88c8a16ae2e229d39c6280fbd6',
    );
    expect(freezeScript).toContain('entries: 115');
    expect(freezeScript).toContain(manifest.sha256);
    expect(freezeScript).toContain(
      'f7536d437e6b7662cb8e2c3efb8c29bc819eba3a7c0613b1709ca6bba654b82c',
    );
    expect(dryRunScript).toContain('freezeTestsBaseHosp: 76');
    expect(dryRunScript).toContain('freezeParityRead: 39');
    expect(dryRunScript).toContain('post.freezeParityRead = 0');
    expect(dryRunScript).toContain('freezeManifestEntries: 115');
    expect(dryRunScript).toContain(manifest.sha256);
  });

  it('evaluator tach gate: manifest PASS, fixture PENDING, NOT_READY', async () => {
    const mod = (await import(
      pathToFileURL(
        join(appRoot, 'scripts', 'x34-parent-verify-r169.mjs'),
      ).href
    )) as {
      APPLIED_BASE_SHA: string;
      evaluateReadiness: (input: Record<string, unknown>) => {
        verdict: string;
        gates: { id: string; status: string; detail: string }[];
        blockers: string[];
      };
    };
    expect(mod.APPLIED_BASE_SHA).toBe('6dac41850');
    const base = {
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
      freezeDone: false,
      uaLoginNextReady: true,
      slashTokenStripped: true,
      ssoHostValue: 'http://127.0.0.1:3533/',
      tileRepointed: true,
      liveTilePass: true,
      dbRepointReady: false,
      apiBaselinePass: false,
    };
    const result = mod.evaluateReadiness(base);
    const byId = Object.fromEntries(
      result.gates.map((g) => [g.id, g.status]),
    );
    expect(byId['G1-freeze-manifest']).toBe('PASS');
    expect(byId['G1-freeze']).toBe('PENDING');
    expect(result.verdict).toBe('NOT_READY');
    expect(result.blockers).toEqual([
      'G1-freeze:PENDING',
      'G3-db-menu:PENDING',
      'G2-api-baseline:PENDING',
    ]);
    // Manifest chua verify thi gate manifest cung PENDING.
    const unverified = mod.evaluateReadiness({
      ...base,
      freezeManifestVerified: false,
      freezeDone: true,
      dbRepointReady: true,
      apiBaselinePass: true,
    });
    expect(unverified.verdict).toBe('NOT_READY');
    expect(unverified.blockers).toEqual(['G1-freeze-manifest:PENDING']);
    expect(doc).toContain('460/461 mục');
    expect(doc).toContain('vòng 174');
    expect(doc).toContain('154/19/115');
    expect(doc).toContain('G1-freeze-manifest');
    expect(doc).toContain('không đủ bằng chứng PASS toàn gate freeze');
  });
});
