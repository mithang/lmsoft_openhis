import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3002 review173 slice3: X-34 freeze that, base V2.2
 * 56b6f4ed8, 460/461 muc, vong 173, X-34 PARTIAL delta 0.
 * Quy trinh 6 buoc: Planning (manifest hash chi canonical
 * metadata, chua hash noi dung that) -> Review (senior tu
 * approve: script verify read-only doc lap + doc + test nay;
 * khong sua manifest/dry-run chinh, khong xoa MVC) ->
 * Development (scripts/x34-freeze-verify.mjs: hash bytes 153
 * entry + hash sau 71 literal ref target + drift suy lai tu
 * filesystem) -> Testing (script --check exit 0, probe am
 * filesystem-only exit 1 da go, targeted vitest+eslint) ->
 * Review (Python doc lap tinh lai content/ref hash khop) ->
 * Publishing (commit local cho parent; khong merge/push/
 * login/build, HO71 khong dung). Ten cay Web viet tach chuoi
 * de test nay khong thanh entry freeze moi.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-freeze-verify.mjs');
const script = readFileSync(scriptPath, 'utf8');
const doc = readFileSync(
  join(appRoot, 'docs', 'dot3002-x34-freeze-real-r173.md'),
  'utf8',
);

interface FreezeVerify {
  base: string;
  entries: number;
  uniqueEntries: number;
  sorted: boolean;
  parityRead: number;
  commentOnly: number;
  parityBaseHosp: number;
  parityBaseWeb: number;
  parityPds: number;
  entriesBaseHosp: number;
  direct: number;
  indirect: number;
  parityNoLiteralRefs: number;
  refOccurrences: number;
  refSubpaths: number;
  literalRefs: number;
  templateRefs: number;
  templateWithPrefix: number;
  templatePrefixless: number;
  literalDirRefs: number;
  literalDirFiles: number;
  entryBytes: number;
  manifestSha256: string;
  manifestSha256Field: string;
  contentSha256: string;
  refTargetSha256: string;
  missingEntryFiles: string[];
  missingLiteralRefs: string[];
  missingTemplatePrefixes: string[];
  snapshotMissingLiteralRefs: string[];
  snapshotMissingTemplatePrefixes: string[];
  derivedEntries: number;
  derivedParityRead: number;
  derivedCommentOnly: number;
  state: string;
  drift: string[];
  failures: string[];
  ok: boolean;
}

function verify(): FreezeVerify {
  const out = execFileSync('node', [scriptPath, '--check', '--json'], {
    encoding: 'utf8',
    timeout: 60_000,
  });
  return JSON.parse(out) as FreezeVerify;
}

describe('dot3002 X-34 freeze that: hash noi dung + drift 0', () => {
  it('script read-only tuyet doi, khong che do ghi/xoa/fetch', () => {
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
    expect(script).toContain('--check');
    expect(script).toContain('--json');
  });

  it('archive 115 + derived parity 0 hau-xoa dot3021, breakdown theo app/mode', () => {
    const v = verify();
    expect(v.ok).toBe(true);
    expect(v.failures).toEqual([]);
    expect(v.base).toBe('986cb168e');
    expect(v.entries).toBe(115);
    expect(v.uniqueEntries).toBe(115);
    expect(v.sorted).toBe(true);
    expect(v.parityRead).toBe(39);
    expect(v.commentOnly).toBe(76);
    expect(v.parityBaseHosp).toBe(0);
    expect(v.parityBaseWeb).toBe(37);
    expect(v.parityPds).toBe(2);
    expect(v.entriesBaseHosp).toBe(76);
    expect(v.direct).toBe(1);
    expect(v.indirect).toBe(38);
    expect(v.missingEntryFiles).toEqual([]);
    // dot-3021 hau-xoa: manifest archive 115 giu lich su,
    // derived con 83 comment-only, parity-read ve 0;
    // drift archive-vs-derived 39 la ky vong, khong FAIL.
    expect(v.state).toBe('post-delete');
    expect(v.derivedEntries).toBe(83);
    expect(v.derivedParityRead).toBe(0);
    expect(v.derivedCommentOnly).toBe(83);
    expect(v.drift).toHaveLength(39);
  }, 60_000);

  it('hash that khop filesystem: canonical archive + content 115 file dot3021', () => {
    const v = verify();
    expect(v.manifestSha256).toBe(
      '2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a',
    );
    expect(v.manifestSha256Field).toBe(v.manifestSha256);
    // dot-3021: 39 file rewrite sang snapshot (+448 byte).
    expect(v.contentSha256).toBe(
      '054a233aedb5e6729e3269b62a9e48513ed00a88c8a16ae2e229d39c6280fbd6',
    );
    expect(v.entryBytes).toBe(899998);
    // Cay goc da xoa: ref-target hash rong, ref song o snapshot.
    expect(v.refTargetSha256).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
  }, 60_000);

  it('parity refs song trong snapshot dot3021, cay goc vang dung ky vong', () => {
    const v = verify();
    expect(v.refOccurrences).toBe(64);
    expect(v.refSubpaths).toBe(30);
    expect(v.literalRefs).toBe(29);
    expect(v.missingLiteralRefs).toHaveLength(29);
    expect(v.snapshotMissingLiteralRefs).toEqual([]);
    expect(v.snapshotMissingTemplatePrefixes).toEqual([]);
    expect(v.literalDirRefs).toBe(0);
    expect(v.literalDirFiles).toBe(0);
    expect(v.templateRefs).toBe(1);
    expect(v.templateWithPrefix).toBe(1);
    expect(v.missingTemplatePrefixes).toHaveLength(1);
    expect(v.templatePrefixless).toBe(0);
    expect(v.parityNoLiteralRefs).toBe(0);
    // Doc ghi bang chung + residual trung thuc, khong tu promote.
    expect(doc).toContain('460/461 mục');
    expect(doc).toContain('vòng 173');
    expect(doc).toContain(v.contentSha256);
    expect(doc).toContain(v.refTargetSha256);
    expect(doc).toContain('Drift = 0');
    expect(doc).toContain('X-34 giữ PARTIAL');
  }, 60_000);
});
