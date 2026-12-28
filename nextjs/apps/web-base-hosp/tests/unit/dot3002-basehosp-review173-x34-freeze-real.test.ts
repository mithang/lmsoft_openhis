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

  it('153 entry ton tai that, breakdown parity/comment theo app/mode', () => {
    const v = verify();
    expect(v.ok).toBe(true);
    expect(v.failures).toEqual([]);
    expect(v.base).toBe('986cb168e');
    expect(v.entries).toBe(153);
    expect(v.uniqueEntries).toBe(153);
    expect(v.sorted).toBe(true);
    expect(v.parityRead).toBe(134);
    expect(v.commentOnly).toBe(19);
    expect(v.parityBaseHosp).toBe(95);
    expect(v.parityBaseWeb).toBe(37);
    expect(v.parityPds).toBe(2);
    expect(v.entriesBaseHosp).toBe(114);
    expect(v.direct).toBe(13);
    expect(v.indirect).toBe(121);
    expect(v.missingEntryFiles).toEqual([]);
    expect(v.drift).toEqual([]);
  }, 60_000);

  it('hash that khop filesystem: canonical + content 153 file + ref target', () => {
    const v = verify();
    expect(v.manifestSha256).toBe(
      '514d543af761d05853accda257cd0c269832dc8fffd78fab315ede722d90383c',
    );
    expect(v.manifestSha256Field).toBe(v.manifestSha256);
    expect(v.contentSha256).toBe(
      'befbf99190e610a55c93506908e01e0a328c9aaa9d33d81939dc925b1e8aeb71',
    );
    expect(v.entryBytes).toBe(1286112);
    expect(v.refTargetSha256).toBe(
      'b4485fe5644912f8d7259c6c9a6284b575fd2784c17b8e4d3b081639042ece49',
    );
  }, 60_000);

  it('parity refs con ton tai: 71 literal missing 0, template/residual ro', () => {
    const v = verify();
    expect(v.refOccurrences).toBe(184);
    expect(v.refSubpaths).toBe(78);
    expect(v.literalRefs).toBe(71);
    expect(v.missingLiteralRefs).toEqual([]);
    expect(v.literalDirRefs).toBe(4);
    expect(v.literalDirFiles).toBe(284);
    expect(v.templateRefs).toBe(7);
    expect(v.templateWithPrefix).toBe(4);
    expect(v.missingTemplatePrefixes).toEqual([]);
    expect(v.templatePrefixless).toBe(3);
    expect(v.parityNoLiteralRefs).toBe(45);
    // Doc ghi bang chung + residual trung thuc, khong tu promote.
    expect(doc).toContain('460/461 mục');
    expect(doc).toContain('vòng 173');
    expect(doc).toContain(v.contentSha256);
    expect(doc).toContain(v.refTargetSha256);
    expect(doc).toContain('Drift = 0');
    expect(doc).toContain('X-34 giữ PARTIAL');
  }, 60_000);
});
