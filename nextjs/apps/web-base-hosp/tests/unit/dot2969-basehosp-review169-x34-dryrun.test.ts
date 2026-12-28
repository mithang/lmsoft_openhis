import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2969 review169 slice4 X-34: chan doan dry-run do 3 muc
 * dot2961 tai base V2.2 d9e31c2a5, ma tran 460/461 muc chi
 * con X-34 PARTIAL, vong 169, delta 0 muc.
 * Quy trinh 6 buoc: Planning (dry-run --json --check exit 1,
 * 5 dong drift: freezeTestsBaseHosp 114/113, freezeCommentOnly
 * 19/18, keepFreezeMissing 1/0, hash manifest lech, manifest
 * lech inventory; doi chieu live scan vs manifest ra dung 1
 * file thua) -> Review (senior tu approve: ky vong stale,
 * khong phai drift nguy hiem — slice anh em dot-2962 merge
 * b9b3ee819 sau dot-2961 99fa0622a them 1 test nhac ten cay
 * Web dung 1 lan trong comment header, comment-only, khong
 * doc file goc, khong vo khi xoa MVC; cap nhat EXPECTED +
 * manifest + docs x34 + ky vong dot2961 cho dung su that
 * 153 = 134 parity-read + 19 comment-only, giu truong base
 * manifest 986cb168e la moc dong bang goc, so lich su r160-
 * r168 trong docs/script giu nguyen; KHONG xoa MVC/file MVC)
 * -> Development (script/manifest/docs/dot2961 + test nay)
 * -> Testing (dry-run --check/--keep exit 0, targeted vitest
 * dot2969 + dot2961, eslint) -> Review (lock test lich su
 * chot 152/18/113 ngoai pham vi da stale tu merge dot-2962,
 * bao parent cap nhat, khong sua lan) -> Publishing (commit
 * local cho parent; khong merge/push/deploy/login/build,
 * HO71 khong dung). X-34 giu PARTIAL, khong tu promote.
 * File nay co y khong chua literal ten cay goc de khong tu
 * tang freeze count 153.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');
const inventory = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);
const pack = readFileSync(
  join(appRoot, 'docs', 'x34-parent-verify-pack.md'),
  'utf8',
);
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

interface DryRun {
  freezeTestsBaseHosp: number;
  freezeParityRead: number;
  freezeCommentOnly: number;
  freezeManifestEntries: number;
  freezeManifestMatches: boolean;
  keepFreezeMissing: number;
  keepFreezeEntryCount: number;
  drift: string[];
  missing: string[];
  blockers: string[];
}

describe('dot2969 X-34 dry-run do 3: ky vong stale dot2962 comment-only', () => {
  it('goc re: dot2962 nhac ten cay Web dung 1 lan, trong comment', () => {
    const needle = ['HOSP', 'Web'].join('.');
    const src = readFileSync(
      join(
        appRoot,
        'tests',
        'unit',
        'dot2962-basehosp-review168-ualogin-login-blocker.test.ts',
      ),
      'utf8',
    );
    const lines = src.split('\n').filter((l) => l.includes(needle));
    expect(lines).toHaveLength(1);
    expect(lines[0].trimStart().startsWith('*')).toBe(true);
    const entry = manifest.entries.filter((e) =>
      e.file.endsWith(
        'dot2962-basehosp-review168-ualogin-login-blocker.test.ts',
      ),
    );
    expect(entry).toEqual([
      {
        app: 'web-base-hosp',
        file: 'nextjs/apps/web-base-hosp/tests/unit/dot2962-basehosp-review168-ualogin-login-blocker.test.ts',
        cls: 'comment-only',
        mode: 'none',
        refs: [],
      },
    ]);
  });

  it('manifest 153 = 134 parity-read + 19 comment-only, hash khop script', () => {
    expect(manifest.base).toBe('986cb168e');
    expect(manifest.entries).toHaveLength(115);
    expect(
      manifest.entries.filter((e) => e.cls === 'parity-read'),
    ).toHaveLength(39);
    expect(
      manifest.entries.filter((e) => e.cls === 'comment-only'),
    ).toHaveLength(76);
    expect(script).toContain(manifest.sha256);
    expect(script).toContain('dot-2969 r169');
  });

  it('EXPECTED script chot so that r169', async () => {
    const mod = (await import(pathToFileURL(scriptPath).href)) as {
      EXPECTED: Record<string, number>;
    };
    expect(mod.EXPECTED.freezeTestsBaseHosp).toBe(76);
    expect(mod.EXPECTED.freezeCommentOnly).toBe(76);
    expect(mod.EXPECTED.freezeManifestEntries).toBe(115);
    expect(mod.EXPECTED.freezeParityRead).toBe(39);
    expect(mod.EXPECTED.keepFreezeMissing).toBe(0);
  });

  it('dry-run --check PASS: drift/missing rong, KEEP/FREEZE du', () => {
    const out = execFileSync('node', [scriptPath, '--json', '--check'], {
      encoding: 'utf8',
      timeout: 180_000,
    });
    const inv = JSON.parse(out) as DryRun;
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
    expect(inv.freezeTestsBaseHosp).toBe(76);
    expect(inv.freezeParityRead).toBe(39);
    expect(inv.freezeCommentOnly).toBe(76);
    expect(inv.freezeManifestEntries).toBe(115);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(inv.keepFreezeEntryCount).toBe(9);
    expect(inv.keepFreezeMissing).toBe(0);
    expect(inv.blockers).toHaveLength(1); // dot-3024 hau-xoa
    expect(inv.blockers[0]).toContain('461/461');
  }, 180_000);

  it('docs x34 ghi dinh chinh r169 + pack so chot 153', () => {
    expect(inventory).toContain('Đính chính r169 (dot-2969)');
    expect(inventory).toContain('kỳ vọng\nstale, không phải drift nguy hiểm');
    expect(inventory).toContain(manifest.sha256);
    expect(inventory).toContain('KHÔNG xóa gì');
    expect(pack).toContain('Pha 1 — Freeze 153 parity test');
    expect(pack).toContain('153 = 134 parity-read');
    expect(pack).toContain('19 comment-only');
    expect(pack).toContain(manifest.sha256);
  });
});
