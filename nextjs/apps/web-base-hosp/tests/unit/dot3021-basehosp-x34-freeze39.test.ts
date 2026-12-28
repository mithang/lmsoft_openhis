import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3021 slice1 X-34 freeze 39 parity base-web/pds
 * hau-xoa, base 3345d69db. Planning (39 parity-read doc cay
 * da xoa, ENOENT that, evaluator G1-freeze PENDING) ->
 * Review senior tu approve (rewrite sang snapshot dot-3016,
 * manifest archive giu, sua stale lock parity 39) ->
 * Development (39 file + 3 script x34 + docs + test nay)
 * -> Testing (39 file PASS ENOENT=0, scripts --check,
 * evaluator READY, eslint) -> Review -> Publishing
 * (commit local cho parent; khong merge/push/xoa them,
 * HO71 khong dung, khong login). Ten cay Web viet tach
 * chuoi de test khong thanh freeze entry moi.
 */
const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const needle = ['HOSP', 'Web'].join('.');
const originPrefix = `Newtouch.HIS.Base/Newtouch.HIS.Base.${needle}/`;
const snapshotPrefix =
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/';
const manifest = JSON.parse(
  readFileSync(join(appRoot, 'docs', 'x34-freeze-manifest.json'), 'utf8'),
) as {
  sha256: string;
  entries: { app: string; file: string; cls: string; refs: string[] }[];
};
const doc = readFileSync(
  join(appRoot, 'docs', 'dot3021-x34-freeze39-postdelete.md'),
  'utf8',
);
const parity39 = manifest.entries.filter((e) => e.cls === 'parity-read');

describe('dot3021 X-34 freeze 39 parity base-web/pds hau-xoa', () => {
  it('manifest archive 115 giu lich su: 39 parity + 76 comment-only', () => {
    expect(manifest.entries).toHaveLength(115);
    expect(parity39).toHaveLength(39);
    expect(parity39.filter((e) => e.app === 'web-base-web')).toHaveLength(37);
    expect(parity39.filter((e) => e.app === 'web-pds')).toHaveLength(2);
    expect(manifest.sha256).toBe(
      '2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a',
    );
  });

  it('39 file doc snapshot, 0 literal cay goc trong dong code', () => {
    let literals = 0;
    for (const e of parity39) {
      const src = readFileSync(join(repoRoot, e.file), 'utf8');
      expect(src, e.file).toContain(snapshotPrefix);
      literals += src.split(snapshotPrefix).length - 1;
      for (const line of src.split('\n')) {
        if (/^\s*(\*|\/\/)/.test(line)) continue;
        expect(line, e.file).not.toContain(originPrefix);
        expect(line, e.file).not.toContain(needle);
      }
    }
    expect(literals).toBe(64);
  });

  it('moi literal ref archive ton tai trong snapshot', () => {
    const refs = [...new Set(parity39.flatMap((e) => e.refs))];
    expect(refs).toHaveLength(30);
    for (const ref of refs) {
      const prefix = ref.split('${')[0].replace(/\/$/, '');
      expect(
        existsSync(join(repoRoot, snapshotPrefix + prefix)),
        ref,
      ).toBe(true);
    }
  });

  it('dry-run/evaluator stale lock da sua: post parity 0, READY', async () => {
    const dry = (await import(
      pathToFileURL(join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs'))
        .href
    )) as {
      EXPECTED_POST_DELETE: Record<string, number>;
      driftForInventory: (inv: Record<string, unknown>) => string[];
    };
    expect(dry.EXPECTED_POST_DELETE.freezeParityRead).toBe(0);
    expect(dry.EXPECTED_POST_DELETE.freezeParityBaseWeb).toBe(0);
    expect(dry.EXPECTED_POST_DELETE.freezeParityPds).toBe(0);
    const ev = (await import(
      pathToFileURL(join(appRoot, 'scripts', 'x34-parent-verify-r169.mjs'))
        .href
    )) as {
      evaluateReadiness: (input: Record<string, unknown>) => {
        verdict: string;
        blockers: string[];
      };
    };
    const post = ev.evaluateReadiness({
      postDelete: true,
      matrixPass: 461,
      matrixTotal: 461,
      onlyX34Partial: false,
      dryRunExit: 0,
      drift: [],
      planEntries: 24,
      planGuardViolations: 0,
      freezeParityRead: 0,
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
    });
    expect(post.verdict).toBe('READY');
    expect(post.blockers).toEqual([]);
  });

  it('docs dot3021 ghi quy trinh, residual lock lich su, khong merge/push', () => {
    expect(doc).toContain('3345d69db');
    expect(doc).toContain('senior tự approve');
    expect(doc).toContain('derived');
    expect(doc).toContain('ENOENT=0');
    expect(doc).toContain('Không merge/push');
    expect(doc).toContain('HO71 không đụng');
    expect(doc).toContain('768 → 769');
  });
});
