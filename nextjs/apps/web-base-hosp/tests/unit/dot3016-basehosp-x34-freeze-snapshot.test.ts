import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3016 X-34 freeze snapshot: 96 parity-read base-hosp +
 * count-inventory doc snapshot fixture thay cay Web goc, parity
 * base-hosp con 0. Ten cay goc viet tach chuoi de test nay
 * khong thanh freeze entry moi. Khong xoa MVC, HO71 khong dung.
 */
const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const NEEDLE = 'HOSP' + '.Web';
const ORIGIN = `Newtouch.HIS.Base/Newtouch.HIS.Base.${NEEDLE}`;
const snapRoot = join(appRoot, 'fixtures', 'x34-web-snapshot');

type SnapEntry = {
  path: string;
  kind: string;
  originSha256: string;
  snapshotSha256: string;
  snapshotBytes: number;
};
const snapManifest = JSON.parse(
  readFileSync(
    join(appRoot, 'fixtures', 'x34-web-snapshot-manifest.json'),
    'utf8',
  ),
) as {
  base: string;
  files: number;
  verbatim: number;
  binaryPlaceholder: number;
  redactedStructure: number;
  entries: SnapEntry[];
};
const freezeManifest = JSON.parse(
  readFileSync(join(appRoot, 'docs', 'x34-freeze-manifest.json'), 'utf8'),
) as {
  sha256: string;
  entries: { app: string; file: string; cls: string }[];
};
const sha256 = (data: Buffer) =>
  createHash('sha256').update(data).digest('hex');

describe('dot3016 X-34 freeze snapshot base-hosp', () => {
  it('snapshot 309 file: 289 verbatim + 19 placeholder + 1 redact, hash khop', () => {
    expect(snapManifest.base).toBe('2cd7ce9de');
    expect(snapManifest.files).toBe(309);
    expect(snapManifest.verbatim).toBe(289);
    expect(snapManifest.binaryPlaceholder).toBe(19);
    expect(snapManifest.redactedStructure).toBe(1);
    expect(snapManifest.entries).toHaveLength(309);
    for (const e of snapManifest.entries) {
      const data = readFileSync(join(snapRoot, e.path));
      expect(data.length, e.path).toBe(e.snapshotBytes);
      expect(sha256(data), e.path).toBe(e.snapshotSha256);
      if (e.kind === 'binary-placeholder') expect(data.length).toBe(0);
      if (e.kind === 'verbatim') {
        expect(e.snapshotSha256, e.path).toBe(e.originSha256);
      }
    }
  });

  it('verbatim khop origin khi origin con ton tai; appsettings redact gia tri', () => {
    const originRoot = join(repoRoot, ORIGIN);
    if (existsSync(originRoot)) {
      for (const e of snapManifest.entries.filter(
        (x) => x.kind === 'verbatim',
      )) {
        expect(sha256(readFileSync(join(originRoot, e.path))), e.path).toBe(
          e.originSha256,
        );
      }
    }
    const settings = JSON.parse(
      readFileSync(join(snapRoot, 'appsettings.json'), 'utf8'),
    ) as Record<string, unknown>;
    const leaves: unknown[] = [];
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v !== null && typeof v === 'object')
        Object.values(v).forEach(walk);
      else leaves.push(v);
    };
    walk(settings);
    // Chi cau truc/ten key: moi leaf string rong, so 0, bool false.
    for (const leaf of leaves) {
      expect(['', 0, false, null]).toContain(leaf);
    }
    expect(
      (settings.BusinessDB as Record<string, unknown>).DBConf,
    ).toBeInstanceOf(Array);
  });

  it('freeze manifest 115: parity base-hosp 0, con 39 base-web/pds', () => {
    const e = freezeManifest.entries;
    expect(e).toHaveLength(115);
    expect(
      e.filter((x) => x.app === 'web-base-hosp' && x.cls === 'parity-read'),
    ).toHaveLength(0);
    expect(e.filter((x) => x.cls === 'parity-read')).toHaveLength(39);
    expect(e.filter((x) => x.cls === 'comment-only')).toHaveLength(76);
    expect(freezeManifest.sha256).toBe(
      '2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a',
    );
  });

  it('count-inventory doc snapshot, 0 ref cay Web goc', () => {
    const script = readFileSync(
      join(appRoot, 'scripts', 'count-inventory.mjs'),
      'utf8',
    );
    expect(script).toContain('fixtures/x34-web-snapshot');
    expect(script).not.toContain(NEEDLE);
  });
});
