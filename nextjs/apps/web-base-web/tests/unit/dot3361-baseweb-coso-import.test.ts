import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3361 (vòng 3 web-base-web, base V2.2 6e081a91d): sửa lỗi tsc
 * có sẵn trên base — dot-3350 thêm <TopOrgsClient /> vào trang
 * /co-so nhưng thiếu import nên tsc báo Cannot find name
 * 'TopOrgsClient' tại page.tsx dòng 41. Component đã tồn tại đúng
 * đường dẫn src/components/TopOrgsClient.tsx (named export), chỉ
 * bổ sung import, không đổi hành vi. Đồng thời README cập nhật số
 * ma trận theo dot-3356: PASS 111 / PARTIAL 0 / MISSING 1 /
 * BLOCKED 19 (trước ghi 109/2/1/19 của vòng 1).
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const page = readFileSync(join(root, 'src/app/co-so/page.tsx'), 'utf8');
const grid = readFileSync(join(root, 'src/components/TopOrgsClient.tsx'), 'utf8');
const readme = readFileSync(join(root, 'README.md'), 'utf8');

describe('dot-3361 import TopOrgsClient cho /co-so', () => {
  it('trang import đúng named export từ component đã tồn tại', () => {
    expect(grid).toContain('export function TopOrgsClient()');
    expect(page).toContain(
      "import { TopOrgsClient } from '@/components/TopOrgsClient';",
    );
    expect(page).toContain('<TopOrgsClient />');
    // Import phải đứng trước JSX dùng nó (đầu file, cùng nhóm import).
    expect(page.indexOf('TopOrgsClient')).toBeLessThan(
      page.indexOf('<TopOrgsClient />'),
    );
  });

  it('README ghi số ma trận dot-3356 111/0/1/19, hết số vòng 1', () => {
    expect(readme).toContain('PASS 111 / PARTIAL 0 / MISSING 1 / BLOCKED 19');
    expect(readme).not.toContain('PASS 109 / PARTIAL 2');
  });
});
