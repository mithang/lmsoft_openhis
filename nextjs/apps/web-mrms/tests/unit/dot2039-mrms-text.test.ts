import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2039: text hư hại mất đầu câu do quét bulk cũ (cùng mẫu dot-2038:
// "Danh mục"->"Mục", "Chi tiết"->"Tiết", "Thanh toán"->"Toán", "Vai trò"->"Trò").
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2039 web-mrms text fix', () => {
  it('desc danh mục + chi tiết trang đầu/phí đủ đầu câu', () => {
    const home = read('src/app/page.tsx');
    expect(home).toContain("desc: 'Danh mục khoa ");
    expect(home).toContain("desc: 'Danh mục phí ");
    expect(read('src/app/trang-dau-benh-an/thong-tin-benh-nhan/page.tsx'))
      .toContain('>Chi tiết trang đầu ');
    expect(read('src/app/trang-dau-benh-an/thong-tin-phi/page.tsx'))
      .toContain('>Chi tiết phí ');
  });
});
