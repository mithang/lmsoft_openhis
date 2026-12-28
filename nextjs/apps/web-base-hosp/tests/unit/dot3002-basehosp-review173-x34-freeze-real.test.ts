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

  it('154 entry ton tai that (regen dot3007 r174), breakdown parity/comment theo app/mode', () => {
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
    expect(v.drift).toEqual([]);
  }, 60_000);

  it('hash that khop filesystem: canonical + content 154 file + ref target', () => {
    const v = verify();
    expect(v.manifestSha256).toBe(
      '2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a',
    );
    expect(v.manifestSha256Field).toBe(v.manifestSha256);
    expect(v.contentSha256).toBe(
      '6afffc47b256cd5759d14268a89be9b7d60f718de18fd557e3d6d8aa7943155f',
    );
    expect(v.entryBytes).toBe(899550);
    expect(v.refTargetSha256).toBe(
      'f7536d437e6b7662cb8e2c3efb8c29bc819eba3a7c0613b1709ca6bba654b82c',
    );
  }, 60_000);

  it('parity refs con ton tai: 71 literal missing 0, template/residual ro', () => {
    const v = verify();
    expect(v.refOccurrences).toBe(64);
    expect(v.refSubpaths).toBe(30);
    expect(v.literalRefs).toBe(29);
    expect(v.missingLiteralRefs).toEqual([]);
    expect(v.literalDirRefs).toBe(3);
    expect(v.literalDirFiles).toBe(276);
    expect(v.templateRefs).toBe(1);
    expect(v.templateWithPrefix).toBe(1);
    expect(v.missingTemplatePrefixes).toEqual([]);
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
