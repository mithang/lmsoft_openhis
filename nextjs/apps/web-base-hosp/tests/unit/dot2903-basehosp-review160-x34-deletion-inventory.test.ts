import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2903 review160 slice4 X-34: khóa deletion inventory/plan xóa
 * Web MVC HOSP.Web (5233) + script dry-run read-only
 * scripts/x34-deletion-dry-run.mjs. Quy trình 6 bước: Planning
 * (kiểm kê lại tại 079103f3a, đối chiếu prep r159) -> Review
 * (senior tự approve: sửa 3 chỗ r159 sai/thiếu — API 38 file không
 * phải 37; AppId newtouch.base.web vẫn sống trong Next BFF nên
 * không gỡ đăng ký DB; 152 test parity-read HOSP.Web +
 * count-inventory.mjs phải freeze trước, r159 chưa kê) ->
 * Development (script dry-run phân loại DELETE/REPOINT/FREEZE/
 * KEEP/HISTORICAL, không chế độ xóa) -> Testing (test này) ->
 * Review -> Publishing (parent merge; xóa thật chỉ parent khi
 * 461/461 + verify, worker không xóa/merge/push/deploy/login).
 * X-34 giữ PARTIAL, không tự promote.
 * dot-2980 r170: ky vong freeze cap nhat 153/19/114 (entry
 * comment-only dot2962, manifest regen r169); so 152/18/113
 * trong header la lich su vong goc.
 */

const appRoot = join(__dirname, '..', '..');
const scriptPath = join(appRoot, 'scripts', 'x34-deletion-dry-run.mjs');
const script = readFileSync(scriptPath, 'utf8');
const doc = readFileSync(join(appRoot, 'docs', 'test-deploy-matrix.md'), 'utf8');

interface DryRun {
  webFiles: number;
  apiFiles: number;
  infraFiles: number;
  baseWebFiles: number;
  freezeTestsBaseHosp: number;
  freezeTestsBaseWeb: number;
  freezeTestsPds: number;
  freezeTestsOther: number;
  historicalRefs: number;
  projectRefsToWeb: number;
  deleteRefs: { file: string; present: boolean }[];
  repointRefs: { file: string; present: boolean }[];
  keepRefs: { file: string; present: boolean }[];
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

describe('dot2903 X-34 deletion inventory dry-run', () => {
  it('script read-only: không API ghi/xóa file, không DB/mạng', () => {
    for (const banned of [
      'writeFileSync', 'appendFileSync', 'unlinkSync', 'rmSync',
      'renameSync', 'mkdirSync', 'createWriteStream', 'fetch(',
    ]) {
      expect(script, banned).not.toContain(banned);
    }
    expect(script).toContain('KHÔNG xóa');
  });

  it('đếm cây DELETE/KEEP khớp filesystem thật', () => {
    const inv = dryRun();
    expect(inv.webFiles).toBe(309);
    expect(inv.apiFiles).toBe(38);
    expect(inv.infraFiles).toBe(348);
    expect(inv.baseWebFiles).toBe(138);
    expect(inv.projectRefsToWeb).toBe(0);
    expect(inv.drift).toEqual([]);
    expect(inv.missing).toEqual([]);
  }, 60_000);

  it('FREEZE: test parity-read HOSP.Web phải đóng băng trước khi xóa', () => {
    const inv = dryRun();
    // Gồm chính file test này (chuỗi HOSP.Web trong comment/assert).
    expect(inv.freezeTestsBaseHosp).toBe(114);
    expect(inv.freezeTestsBaseWeb).toBe(37);
    expect(inv.freezeTestsPds).toBe(2);
    expect(inv.freezeTestsOther).toBe(0);
  }, 60_000);

  it('DELETE/REPOINT/KEEP ref đều còn hiện diện đúng inventory', () => {
    const inv = dryRun();
    expect(inv.deleteRefs).toHaveLength(7);
    expect(inv.repointRefs).toHaveLength(4);
    expect(inv.keepRefs).toHaveLength(5);
    for (const ref of [...inv.deleteRefs, ...inv.repointRefs, ...inv.keepRefs]) {
      expect(ref.present, ref.file).toBe(true);
    }
  }, 60_000);

  it('blocker xóa còn nguyên: gate 461/461, UALogin, freeze, menu DB', () => {
    const inv = dryRun();
    expect(inv.blockers).toHaveLength(4);
    expect(inv.blockers.join('\n')).toContain('461/461');
    expect(inv.blockers.join('\n')).toContain('/Login/UALogin');
  }, 60_000);

  it('ma trận ghi plan r160 + đính chính r159, không tự promote X-34', () => {
    expect(doc).toContain('dot-2903 (r160)');
    expect(doc).toContain('x34-deletion-dry-run.mjs');
    expect(doc).toContain('153 test');
    expect(doc).toContain('API 38 file');
    expect(doc).toContain('không tự promote X-34');
  });
});
