import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KNOWN_NEXT_HREFS } from '@/lib/dynamic-menu';

/**
 * dot-3042 (residual dot-3037): nhãn số trang hiện hành phải khớp
 * recount thật — 69 page.tsx = 61 href menu (KNOWN_NEXT_HREFS) +
 * 4 page tĩnh ngoài menu + 4 page động. Trước đây README/
 * ROUTE-INVENTORY/package.json ghi 68 page và trang chủ ghi
 * "Đủ 59 trang" (số đợt 4) trong khi page thứ 69 `/doi-mat-khau`
 * đã thêm ở dot-2865. Test khóa cả bốn bề mặt nhãn + phân rã
 * 61 + 4 + 4; thêm/bớt page hoặc href menu mà không sửa nhãn
 * thì FAIL có chủ đích. Hằng số INVENTORY_COUNT.pages do
 * dot-3037 sửa 68 -> 69 (test dot-2534 xanh khi hai slice cùng
 * vào), slice này không đụng src/lib/inventory-count.ts.
 */

const appRoot = join(__dirname, '..', '..');
const srcApp = join(appRoot, 'src', 'app');

function pageRoutes(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) pageRoutes(full, out);
    else if (entry.name === 'page.tsx') {
      const rel = relative(srcApp, dir);
      out.push(rel === '' ? '/' : `/${rel.split(/[\\/]/).join('/')}`);
    }
  }
  return out;
}

const pages = pageRoutes(srcApp).sort();
const readme = readFileSync(join(appRoot, 'README.md'), 'utf8');
const inventory = readFileSync(join(appRoot, 'ROUTE-INVENTORY.md'), 'utf8');
const pkg = JSON.parse(readFileSync(join(appRoot, 'package.json'), 'utf8'));
const home = readFileSync(join(srcApp, 'page.tsx'), 'utf8');

describe('dot-3042 nhãn 69 page / 61 href menu (residual dot-3037)', () => {
  it('recount thật: 69 page = 61 href menu + 4 tĩnh ngoài menu + 4 động', () => {
    expect(pages).toHaveLength(69);
    expect(KNOWN_NEXT_HREFS).toHaveLength(61);
    expect(new Set(KNOWN_NEXT_HREFS).size).toBe(61);
    for (const href of KNOWN_NEXT_HREFS) expect(pages).toContain(href);
    expect(pages.filter((p) => p.includes('['))).toEqual([
      '/du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode]',
      '/du-lieu-co-ban/danh-muc-thuoc/[ypCode]',
      '/du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode]',
      '/to-chuc/nguoi-dung/[account]',
    ]);
    expect(
      pages.filter((p) => !p.includes('[') && !KNOWN_NEXT_HREFS.includes(p)),
    ).toEqual([
      '/doi-mat-khau',
      '/du-lieu-co-ban/khoa-duoc/danh-sach-mo',
      '/forbidden',
      '/login',
    ]);
  });

  it('README + ROUTE-INVENTORY + package.json ghi 69 page, hết 68 hiện hành', () => {
    expect(readme).toContain('**69 page**');
    expect(readme).toContain('61 href menu');
    expect(readme).not.toContain('**68 page**');
    expect(inventory).toContain('**69** `page.tsx`');
    expect(inventory).toContain(
      '69 = 61 href menu + 4 page tĩnh ngoài menu + 4 page động',
    );
    expect(inventory).not.toContain('**68** `page.tsx`');
    expect(pkg.description).toContain('69 page (61 href menu)');
    expect(pkg.description).not.toContain('68 page');
  });

  it('trang chủ ghi đúng 69 trang / 61 liên kết, tiếng Việt có dấu', () => {
    expect(home).toContain(
      'Đủ 69 trang (61 liên kết trong menu điều hướng) theo danh mục chức năng:',
    );
    expect(home).not.toContain('Đủ 59 trang');
  });
});
