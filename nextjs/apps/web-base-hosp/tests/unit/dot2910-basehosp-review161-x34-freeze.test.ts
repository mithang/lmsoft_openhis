import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2910 review161 slice5 X-34: freeze inventory 152 test nhắc
 * cây Web MVC gốc + checklist parent verify 461/461. Quy trình
 * 6 bước: Planning (phân loại lại theo path literal trong dòng
 * code) -> Review (senior tự approve: đính chính r160 — chỉ 134
 * parity-read direct 13/indirect 121 phải fixture/rewrite, 18
 * comment-only không vỡ; manifest đóng băng + hash, không chép
 * nguyên cây Web làm fixture) -> Development (dry-run --freeze/
 * --checklist + docs/x34-freeze-manifest.json) -> Testing (test
 * này + dot2903 + dot2548, eslint targeted) -> Review ->
 * Publishing (commit local chờ parent; xóa thật chỉ parent khi
 * 461/461 + verify, worker không xóa/merge/push/deploy/login).
 * X-34 giữ PARTIAL, không tự promote. File test này cố ý không
 * chứa literal tên cây gốc để không tự tăng count 152.
 * dot-2980 r170: ky vong freeze cap nhat 153/19/114 (entry
 * comment-only dot2962, manifest regen r169); so 152/18/113
 * trong header la lich su vong goc.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');
const doc = readFileSync(join(appRoot, 'docs', 'test-deploy-matrix.md'), 'utf8');
const manifest = JSON.parse(
  readFileSync(join(appRoot, 'docs', 'x34-freeze-manifest.json'), 'utf8'),
) as {
  base: string;
  sha256: string;
  entries: { app: string; file: string; cls: string; mode: string; refs: string[] }[];
};

interface DryRun {
  freezeTestsBaseHosp: number;
  freezeTestsBaseWeb: number;
  freezeTestsPds: number;
  freezeParityRead: number;
  freezeParityBaseHosp: number;
  freezeParityBaseWeb: number;
  freezeParityPds: number;
  freezeDirect: number;
  freezeIndirect: number;
  freezeCommentOnly: number;
  freezeRefSubpaths: number;
  freezeLiteralRefsMissing: number;
  freezeManifestSha256: string;
  freezeManifestMatches: boolean;
  parentChecklist: string[];
  blockers: string[];
  drift: string[];
  missing: string[];
}

function dryRun(): DryRun {
  const out = execFileSync('node', [scriptPath, '--json', '--check'], {
    encoding: 'utf8',
    timeout: 60_000,
  });
  return JSON.parse(out) as DryRun;
}

describe('dot2910 X-34 freeze inventory + checklist parent 461', () => {
  it('script vẫn read-only, có --freeze/--checklist, không chế độ xóa', () => {
    for (const banned of [
      'writeFileSync', 'appendFileSync', 'unlinkSync', 'rmSync',
      'renameSync', 'mkdirSync', 'createWriteStream', 'fetch(',
    ]) {
      expect(script, banned).not.toContain(banned);
    }
    expect(script).toContain('--freeze');
    expect(script).toContain('--checklist');
    expect(script).toContain('KHÔNG xóa');
  });

  it('153 = 134 parity-read (95/37/2, direct 13/indirect 121) + 19 comment-only', () => {
    const inv = dryRun();
    expect(inv.freezeTestsBaseHosp).toBe(114);
    expect(inv.freezeTestsBaseWeb).toBe(37);
    expect(inv.freezeTestsPds).toBe(2);
    expect(inv.freezeParityRead).toBe(134);
    expect(inv.freezeParityBaseHosp).toBe(95);
    expect(inv.freezeParityBaseWeb).toBe(37);
    expect(inv.freezeParityPds).toBe(2);
    expect(inv.freezeDirect).toBe(13);
    expect(inv.freezeIndirect).toBe(121);
    expect(inv.freezeCommentOnly).toBe(19);
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
  }, 60_000);

  it('78 subpath tham chiếu, literal missing 0, manifest khớp hash đóng băng', () => {
    const inv = dryRun();
    expect(inv.freezeRefSubpaths).toBe(78);
    expect(inv.freezeLiteralRefsMissing).toBe(0);
    expect(inv.freezeManifestMatches).toBe(true);
    expect(manifest.base).toBe('986cb168e');
    expect(manifest.sha256).toBe(inv.freezeManifestSha256);
    expect(manifest.entries).toHaveLength(153);
    const files = manifest.entries.map((e) => e.file);
    expect(files).toEqual([...files].sort());
    expect(new Set(files).size).toBe(153);
    const commentOnly = manifest.entries.filter((e) => e.cls === 'comment-only');
    expect(commentOnly).toHaveLength(19);
    expect(commentOnly.every((e) => e.app === 'web-base-hosp' && e.refs.length === 0)).toBe(true);
  }, 60_000);

  it('checklist parent verify 461/461 đủ 8 mục gate/freeze/repoint/rollback', () => {
    const inv = dryRun();
    expect(inv.parentChecklist).toHaveLength(8);
    const joined = inv.parentChecklist.join('\n');
    for (const needle of [
      '461/461', '77 signed-off', 'desktop+mobile', 'ENOENT=0',
      '/Login/UALogin', 'Sys_ShortcutMenu', '309 file', 'ZZFAKE=0', 'rollback',
    ]) {
      expect(joined, needle).toContain(needle);
    }
    expect(inv.blockers).toHaveLength(4);
  }, 60_000);

  it('ma trận ghi §r161 đính chính r160 + freeze theo app, không tự promote', () => {
    expect(doc).toContain('dot-2910 (r161)');
    expect(doc).toContain('153 test');
    expect(doc).toContain('comment-only 19');
    expect(doc).toContain('x34-freeze-manifest.json');
    expect(doc).toContain('base-hosp 95 → base-web 37 → pds 2');
    expect(doc).toContain('Checklist parent verify 461/461');
    expect(doc).toContain('không tự promote X-34');
  });
});
