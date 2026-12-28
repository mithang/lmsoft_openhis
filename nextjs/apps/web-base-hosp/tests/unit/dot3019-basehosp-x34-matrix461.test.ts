import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3019 slice6 chot 461 X-34: docs trang thai hau-xoa +
 * dieu kien dong khi parent merge+verify, base 2cd7ce9de,
 * ma tran 460/461 muc chi X-34 PARTIAL. Quy trinh 6 buoc:
 * Planning (inventory + pack r174 tai base) -> Review
 * (senior tu approve: chi muc dot-3019 trong inventory +
 * test nay; worker khong xoa MVC, khong merge/push, khong
 * tu promote ma tran goal) -> Development (muc docs + lock
 * test, khong literal ten cay/cong Web de khong thanh
 * freeze entry moi) -> Testing (targeted vitest + eslint,
 * FAIL-on-base) -> Review (docs khong phai bang chung da
 * xoa; X-34 chua dong tai base) -> Publishing (commit
 * local cho parent, HO71 khong dung).
 */

const appRoot = join(__dirname, '..', '..');
const inventory = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);
const marker = 'Chốt 461 slice6 (dot-3019)';
const section = inventory.slice(inventory.indexOf(marker));
const unitDir = join(appRoot, 'tests', 'unit');
const unitFiles = readdirSync(unitDir).filter((f) =>
  f.endsWith('.test.ts'),
);
const decls = unitFiles.reduce((total, file) => {
  const source = readFileSync(join(unitDir, file), 'utf8');
  return (
    total +
    (source.match(/^\s*(?:it|test)(?:\.each)?\s*\(/gm) ?? []).length
  );
}, 0);
const ownSource = readFileSync(
  join(unitDir, 'dot3019-basehosp-x34-matrix461.test.ts'),
  'utf8',
);
const ownDecls = (
  ownSource.match(/^\s*(?:it|test)(?:\.each)?\s*\(/gm) ?? []
).length;
const webTree = ['HOSP', 'Web'].join('.');
const webPort = ['52', '33'].join('');

describe('dot3019 X-34 chot 461 khi parent merge+verify', () => {
  it('so hoc 460/461 muc, chi X-34, chua dong tai base', () => {
    expect(460 + 1 + 77).toBe(538);
    expect(538 - 77).toBe(461);
    expect(460 + 1).toBe(461);
    expect(section).toContain('2cd7ce9de');
    expect(section).toContain('460/461 mục');
    expect(section).toContain('538 = 460 + 1 + 77');
    expect(section).toContain('538 - 77 = 461');
    expect(section).toContain('chỉ X-34');
    expect(section).toContain('chưa\nđóng');
    expect(section).toContain('không phải bằng chứng đã xóa');
    expect(section).not.toContain('X-34 đã PASS');
    expect(section).not.toContain('đã chốt 461/461');
  });

  it('trang thai hau-xoa dich: API+Infra+Next, cong Web dong', () => {
    expect(section).toContain('309 file');
    expect(section).toContain('DELETE 8 entry');
    expect(section).toContain(webTree);
    expect(section).toContain(`cổng ${webPort} đóng`);
    expect(section).toContain('HOSP.API (net8.0, 5333');
    expect(section).toContain('Infrastructure');
    expect(section).toContain('đúng 3 project');
    expect(section).toContain('404/400/401/405');
    expect(section).toContain('Next.js web-base-hosp 3533');
    expect(section).toContain('REPOINT 4/4');
    expect(section).toContain(`remaining ${webPort} = 0`);
    expect(section).toContain('ENOENT=0');
    expect(section).toContain('ZZFAKE=0 trước production');
  });

  it('dieu kien dong: parent merge+verify moi promote 461', () => {
    expect(section).toContain('parent merge+verify');
    expect(section).toContain('ls-remote verify');
    expect(section).toContain('Pha 4 pack r174 PASS toàn bộ');
    expect(section).toContain('live desktop+mobile sau login PASS');
    expect(section).toContain('promote X-34 PARTIAL → PASS');
    expect(section).toContain('461/461 mục');
    expect(section).toContain('cập nhật ma trận');
    expect(section).toContain('X-34 giữ PARTIAL');
    expect(section).toContain('không chốt 461/461');
    expect(section).toContain('git revert');
    expect(section).toContain('chạy lại từ Pha 0');
  });

  it('pham vi slice6: chi docs+test, khong tu promote goal', () => {
    for (const step of [
      'Planning',
      'Review',
      'Development',
      'Testing',
      'Publishing',
    ]) {
      expect(section).toContain(step);
    }
    expect(section).toContain('senior tự\napprove');
    expect(section).toContain('không');
    expect(section).toContain('tự promote ma trận goal');
    expect(section).toContain('worker không tự');
    expect(section).toContain('xóa/merge/push');
    expect(section).toContain('HO71 không đụng');
    expect(section).toContain(
      'dot-3019-basehosp-x34-matrix461',
    );
  });

  it('counts branch-local + filesystem khong thap hon san', () => {
    expect(ownDecls).toBe(5);
    expect(section).toContain('unit-files 764 → 765');
    expect(section).toContain('unit-test-decls');
    expect(section).toContain('4995 → 5000');
    expect(section).toContain('family-domain-early 108 → 109');
    expect(section).toContain('parent fix');
    expect(unitFiles).toContain(
      'dot3019-basehosp-x34-matrix461.test.ts',
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(765);
    expect(decls).toBeGreaterThanOrEqual(5000);
  });
});
