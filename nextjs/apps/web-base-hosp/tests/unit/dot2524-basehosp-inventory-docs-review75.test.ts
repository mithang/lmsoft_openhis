import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2524 review75 slice3 (X-29/X-30): ROUTE-INVENTORY/README đợt 4
 * (DONE14/SHELL195/BLOCKED-NO-API284, 59 route, 356/500 action) đã stale
 * và tự mâu thuẫn tổng nội bộ. Tài liệu nay ghi SUPERSEDED + định nghĩa
 * đếm ma trận 538 = 502 action (358 signature public unique gồm hook
 * OprBeforeSave + 144 kế thừa) + 36 X, kèm số đếm script tại base
 * d71712b9c. Test này khóa docs khớp code hiện hành: page/route đếm
 * file thật, allowlist đếm khóa thật — code đổi số mà không cập nhật
 * docs+test cùng lúc thì FAIL có chủ đích. Số ma trận (393/124/1/4/16,
 * ảnh chụp r78, cập nhật dot-2534) nằm ngoài repo nên chỉ khóa chuỗi trong docs, không
 * tự promote.
 */

const appRoot = join(__dirname, '..', '..');
const inventory = readFileSync(join(appRoot, 'ROUTE-INVENTORY.md'), 'utf8');
const readme = readFileSync(join(appRoot, 'README.md'), 'utf8');

function countFiles(dir: string, name: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(join(dir, entry.name), name);
    else if (entry.name === name) total += 1;
  }
  return total;
}

describe('dot-2524 inventory docs superseded + định nghĩa đếm', () => {
  it('cả hai docs ghi SUPERSEDED và trỏ ma trận verify386', () => {
    for (const doc of [inventory, readme]) {
      expect(doc).toContain('SUPERSEDED');
      expect(doc).toContain('verify386');
      expect(doc).toContain('538');
    }
  });

  it('định nghĩa 502 = 358 signature (gồm OprBeforeSave) + 144 kế thừa, 36 X', () => {
    expect(inventory).toContain('358 signature public khai báo');
    expect(inventory).toContain('OprBeforeSave');
    expect(inventory).toContain('144 action kế thừa');
    expect(inventory).toContain('36 mục');
    // Lệch lịch sử 356/500 được ghi rõ đã superseded, không sửa ngược.
    expect(inventory).toContain('356 khai báo + 144 kế thừa = 500');
    expect(inventory).toContain('không sửa ngược số lịch sử');
  });

  it('ghi rõ mâu thuẫn tổng nội bộ §1/§3 đợt 4', () => {
    expect(inventory).toContain('14+195+1+284+4 = 498');
    expect(inventory).toContain('14/195/1/285/4 = 499');
  });

  it('số ma trận r78 trong docs khớp recount file ma trận', () => {
    for (const doc of [inventory, readme]) {
      expect(doc.replace(/[\s>]+/g, ' ')).toContain(
        '393 PASS / 124 PARTIAL / 1 STUB / 4 MISSING / 16 BLOCKED',
      );
    }
  });

  it('page/route trong docs khớp đếm file code hiện hành', () => {
    const pages = countFiles(join(appRoot, 'src', 'app'), 'page.tsx');
    const routes = countFiles(join(appRoot, 'src', 'app'), 'route.ts');
    expect(pages).toBe(68);
    expect(routes).toBe(41); // dot-2769 X-15 thêm 2 route print
    expect(inventory).toContain(`**${pages}** \`page.tsx\``);
    expect(inventory).toContain(`**${routes}** \`route.ts\``);
    expect(readme).toContain(`**${pages} page**`);
    expect(readme).toContain(`**${routes} BFF route**`);
  });

  it('allowlist trong docs khớp khóa BASE_READ/WRITE_ACTIONS thật', () => {
    const read = Object.keys(BASE_READ_ACTIONS).length;
    const write = Object.keys(BASE_WRITE_ACTIONS).length;
    expect(read).toBe(170);
    expect(write).toBe(101); // dot-2794 +Staff_FileUpLoad
    expect(read + write).toBe(271);
    expect(inventory).toContain(`**${read + write}** = đọc ${read} + ghi ${write}`);
    expect(readme).toContain(`Allowlist BFF ${read + write} action`);
  });

  it('README không còn khẳng định phạm vi đợt 4 như hiện hành', () => {
    expect(readme).not.toContain('## Phạm vi (đợt 4');
    expect(readme).not.toContain('54 trang shell');
    expect(readme).toContain('## Phạm vi hiện hành');
  });
});
